import { supabase } from "./supabase";
import type { Reservation } from "@/types/Reservation";
import { getCurrentShopId } from "./shop";
import { fetchAll } from "./fetchAll";

// 商品と会計の金額は別の操作で保存するため、予約の登録・編集では受け取らない
type ReservationInput = Omit<Reservation, "id" | "items" | "productTotal">;

type ReservationRow = {
  id: number;
  lane: string;
  customer_id: number;
  customer: string;
  date: string;
  start_time: string;
  end_time: string;
  menu: string;
  price: number;
  memo: string | null;
  status: Reservation["status"];
  completed_at: string | null;
  reservation_items: {
    product_id: number | null;
    product_name: string;
    quantity: number;
  }[];
  sales: { product_total: number } | { product_total: number }[] | null;
};

const RESERVATION_COLUMNS =
  "*, reservation_items(product_id, product_name, quantity), sales(product_total)";

const mapReservation = (row: ReservationRow): Reservation => {
  const sale = Array.isArray(row.sales) ? row.sales[0] : row.sales;

  return {
    id: row.id,
    lane: row.lane,
    customerId: row.customer_id,
    customer: row.customer,
    date: row.date,
    startTime: row.start_time.slice(0, 5),
    endTime: row.end_time.slice(0, 5),
    menu: row.menu,
    price: row.price,
    memo: row.memo ?? "",
    items: row.reservation_items.map((item) => ({
      productId: item.product_id,
      name: item.product_name,
      quantity: item.quantity,
    })),
    productTotal: sale?.product_total ?? null,
    status: row.status,
    completedAt: row.completed_at ?? null,
  };
};

const toRow = (reservation: ReservationInput) => ({
  lane: reservation.lane,
  customer_id: reservation.customerId,
  customer: reservation.customer,
  date: reservation.date,
  start_time: reservation.startTime,
  end_time: reservation.endTime,
  menu: reservation.menu,
  price: reservation.price,
  memo: reservation.memo,
  status: reservation.status,
  completed_at: reservation.completedAt ?? null,
});

export type CheckoutItemInput = {
  productId: number;
  quantity: number;
};

/**
 * 会計情報・購入商品明細・予約の完了状態をDBトランザクションで一括保存する。
 */
export async function completeCheckout(
  reservationId: number,
  servicePrice: number,
  items: CheckoutItemInput[]
): Promise<number> {
  const { data, error } = await supabase.rpc("complete_checkout", {
    p_reservation_id: reservationId,
    p_service_price: servicePrice,
    p_items: items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
    })),
  });

  if (error) {
    throw error;
  }

  if (typeof data !== "number") {
    throw new Error("会計IDを取得できませんでした。");
  }

  return data;
}

/** 予約の商品をまとめて入れ替える。 */
export async function saveReservationItems(
  reservationId: number,
  items: CheckoutItemInput[]
): Promise<void> {
  const { error } = await supabase.rpc("save_reservation_items", {
    p_reservation_id: reservationId,
    p_items: items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
    })),
  });

  if (error) throw error;
}

export async function fetchReservations(): Promise<Reservation[]> {
  const shopId = await getCurrentShopId();

  const rows = await fetchAll<ReservationRow>((from, to) =>
    supabase
      .from("reservations")
      .select(RESERVATION_COLUMNS)
      .eq("shop_id", shopId)
      .order("id")
      .range(from, to)
  );

  return rows.map(mapReservation);
}

export async function createReservation(
  reservation: ReservationInput
): Promise<Reservation> {
  const shopId = await getCurrentShopId();

  const { data, error } = await supabase
    .from("reservations")
    .insert({ shop_id: shopId, ...toRow(reservation) })
    .select(RESERVATION_COLUMNS)
    .single();

  if (error) throw error;

  return mapReservation(data);
}

export async function updateReservation(
  id: number,
  reservation: ReservationInput
): Promise<Reservation> {
  const shopId = await getCurrentShopId();

  const { data, error } = await supabase
    .from("reservations")
    .update(toRow(reservation))
    .eq("id", id)
    .eq("shop_id", shopId)
    .select(RESERVATION_COLUMNS)
    .single();

  if (error) throw error;

  return mapReservation(data);
}

export async function deleteReservation(id: number) {
  const shopId = await getCurrentShopId();

  const { error } = await supabase
    .from("reservations")
    .delete()
    .eq("id", id)
    .eq("shop_id", shopId);

  if (error) throw error;
}
