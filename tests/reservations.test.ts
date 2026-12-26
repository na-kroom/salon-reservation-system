import type { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb, loginAs, USER_A, USER_B } from "./testDb";

let db: PGlite;

beforeEach(async () => {
  db = await createTestDb();
  await loginAs(db, USER_A);
}, 30_000);

afterEach(async () => {
  await db.close();
});

type ReservationOptions = {
  customerId?: number;
  date?: string;
  start?: string;
  end?: string;
  status?: string;
};

const addReservation = async ({
  customerId = 1,
  date = "2026-01-10",
  start = "10:00",
  end = "11:00",
  status = "reserved",
}: ReservationOptions = {}) => {
  const { rows } = await db.query<{ id: number }>(
    `insert into reservations
       (shop_id, customer_id, customer, lane, date, start_time, end_time, menu, status)
     values (1, $1, '顧客', 'A', $2, $3, $4, '', $5) returning id`,
    [customerId, date, start, end, status]
  );
  return rows[0].id;
};

const checkout = (id: number, price = 5000, items = [{ product_id: 1, quantity: 2 }]) =>
  db.query("select complete_checkout($1, $2, $3)", [id, price, JSON.stringify(items)]);

const getStatus = async (id: number) =>
  (await db.query<{ status: string }>("select status from reservations where id = $1", [id])).rows[0]
    .status;

const getSales = async () =>
  (
    await db.query<{ product_total: number; tax: number; total: number; voided: boolean }>(
      "select product_total, tax, total, voided_at is not null as voided from sales order by id"
    )
  ).rows;

describe("予約", () => {
  it("同じレーンで時間が重なる予約は登録できない", async () => {
    await addReservation();
    await expect(addReservation({ start: "10:30", end: "11:30" })).rejects.toThrow(
      "reservations_no_overlap"
    );
  });

  it("前の予約の終了と同時に始まる予約は登録できる", async () => {
    await addReservation();
    await expect(addReservation({ start: "11:00", end: "12:00" })).resolves.toBeTypeOf("number");
  });

  it("キャンセルした時間には、別の予約を登録できる", async () => {
    const id = await addReservation();
    await db.query("update reservations set status = 'cancelled' where id = $1", [id]);
    await expect(addReservation()).resolves.toBeTypeOf("number");
  });
});

describe("会計", () => {
  it("売上を商品マスタの価格で計算し、予約を会計済みにする", async () => {
    const id = await addReservation();
    await checkout(id);

    expect(await getSales()).toEqual([{ product_total: 2000, tax: 700, total: 7700, voided: false }]);
    expect(await getStatus(id)).toBe("completed");
  });

  it("同じ予約を二重に会計できない", async () => {
    const id = await addReservation();
    await checkout(id);

    await expect(checkout(id)).rejects.toThrow("すでに会計済み");
    expect(await getSales()).toHaveLength(1);
  });

  it("途中で失敗したら、売上も予約も変わらない", async () => {
    const id = await addReservation();
    const items = [
      { product_id: 1, quantity: 1 },
      { product_id: 2, quantity: 1 },
    ];

    await expect(checkout(id, 5000, items)).rejects.toThrow("別店舗の商品");
    expect(await getSales()).toHaveLength(0);
    expect(await getStatus(id)).toBe("reserved");
  });

  it("未来の予約は会計できない", async () => {
    const id = await addReservation({ date: "2999-01-01" });
    await expect(checkout(id)).rejects.toThrow("未来の予約");
  });

  it("売上の記録なしに、予約を会計済みにできない", async () => {
    const id = await addReservation();

    await expect(
      db.query("update reservations set status = 'completed' where id = $1", [id])
    ).rejects.toThrow("売上の記録がない");
    await expect(
      addReservation({ start: "13:00", end: "14:00", status: "completed" })
    ).rejects.toThrow("売上の記録がない");
  });

  it("会計済みの予約と売上は、直接変更・削除できない", async () => {
    const id = await addReservation();
    await checkout(id);

    await expect(db.query("update reservations set price = 1 where id = $1", [id])).rejects.toThrow(
      "変更できません"
    );
    await expect(db.query("delete from reservations where id = $1", [id])).rejects.toThrow(
      "削除できません"
    );
    await expect(db.query("update sales set total = 1")).rejects.toThrow("permission denied");
    await expect(db.query("delete from sales")).rejects.toThrow("permission denied");
  });
});

describe("会計の取り消し", () => {
  it("売上の記録を残したまま、会計をやり直せる", async () => {
    const id = await addReservation();
    await checkout(id, 5000);
    await db.query("select void_checkout($1, '施術金額の間違い')", [id]);
    expect(await getStatus(id)).toBe("reserved");

    await checkout(id, 6000);
    expect(await getSales()).toMatchObject([
      { total: 7700, voided: true },
      { total: 8800, voided: false },
    ]);
  });

  it("理由がなければ取り消せない", async () => {
    const id = await addReservation();
    await checkout(id);
    await expect(db.query("select void_checkout($1, ' ')", [id])).rejects.toThrow("理由を入力");
  });
});

describe("店舗ごとのデータ分離", () => {
  it("他店舗のデータは見えない", async () => {
    await checkout(await addReservation());
    await loginAs(db, USER_B);

    expect((await db.query("select * from reservations")).rows).toHaveLength(0);
    expect((await db.query("select * from sales")).rows).toHaveLength(0);
    expect((await db.query("select name from customers")).rows).toEqual([{ name: "顧客2" }]);
  });

  it("他店舗の予約は会計も取り消しもできない", async () => {
    const reserved = await addReservation();
    const completed = await addReservation({ start: "13:00", end: "14:00" });
    await checkout(completed);
    await loginAs(db, USER_B);

    await expect(checkout(reserved, 5000, [])).rejects.toThrow("予約が存在しない");
    await expect(db.query("select void_checkout($1, '返金')", [completed])).rejects.toThrow(
      "予約が存在しない"
    );
  });

  it("他店舗の顧客では予約を登録できない", async () => {
    await expect(addReservation({ customerId: 2 })).rejects.toThrow("reservations_customer_id_fkey");
  });
});
