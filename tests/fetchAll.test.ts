import { describe, expect, it } from "vitest";
import { fetchAll } from "@/utils/fetchAll";

const fakeTable = (count: number) => {
  const rows = Array.from({ length: count }, (_, index) => index);
  return async (from: number, to: number) => ({ data: rows.slice(from, to + 1), error: null });
};

describe("全件取得", () => {
  it.each([0, 1, 999, 1000, 1001, 2500])("%i件を漏れなく取得する", async (count) => {
    const rows = await fetchAll(fakeTable(count));
    expect(rows).toEqual(Array.from({ length: count }, (_, index) => index));
  });

  it("途中で失敗したら、一部だけを返さずエラーにする", async () => {
    const fetchPage = async (from: number) =>
      from === 0
        ? { data: Array.from({ length: 1000 }, () => 1), error: null }
        : { data: null, error: new Error("通信エラー") };

    await expect(fetchAll(fetchPage)).rejects.toThrow("通信エラー");
  });
});
