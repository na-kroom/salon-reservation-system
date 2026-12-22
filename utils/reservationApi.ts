import { supabase } from "./supabase";
import type { Reservation } from "@/types/Reservation";
import { getCurrentShopId } from "./shop";
import { fetchAll } from "./fetchAll";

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

export async function fetchReservations(): Promise<Reservation[]> {
  const shopId = await getCurrentShopId();

    const data = await fetchAll((from, to) =>
    supabase
      .from("reservations")
      .select("*")
      .eq("shop_id", shopId)
      .order("id")
      .range(from, to)
  );

  return data.map((reservation) => ({
    id: reservation.id,
    lane: reservation.lane,
    customerId: reservation.customer_id,
    customer: reservation.customer,
    date: reservation.date,
    startTime: reservation.start_time.slice(0, 5),
    endTime: reservation.end_time.slice(0, 5),
    menu: reservation.menu,
    price: reservation.price,
    memo: reservation.memo ?? "",
    product: reservation.product ?? "",
    status: reservation.status,
    completedAt: reservation.completed_at ?? null,
  }));
}

export async function createReservation(
  reservation: Omit<Reservation, "id">
): Promise<Reservation> {
  const shopId = await getCurrentShopId();

  const { data, error } = await supabase
    .from("reservations")
    .insert({
      shop_id: shopId,
      lane: reservation.lane,
      customer_id: reservation.customerId,
      customer: reservation.customer,
      date: reservation.date,
      start_time: reservation.startTime,
      end_time: reservation.endTime,
      menu: reservation.menu,
      price: reservation.price,
      memo: reservation.memo,
      product: reservation.product,
      status: reservation.status,
      completed_at: reservation.completedAt ?? null,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return {
    id: data.id,
    lane: data.lane,
    customerId: data.customer_id,
    customer: data.customer,
    date: data.date,
    startTime: data.start_time.slice(0, 5),
    endTime: data.end_time.slice(0, 5),
    menu: data.menu,
    price: data.price,
    memo: data.memo ?? "",
    product: data.product ?? "",
    status: data.status,
    completedAt: data.completed_at ?? null,
  };
}
export async function updateReservation(
  id: number,
  reservation: Omit<Reservation, "id">
): Promise<Reservation> {
  const shopId = await getCurrentShopId();

  const { data, error } = await supabase
    .from("reservations")
    .update({
      lane: reservation.lane,
      customer_id: reservation.customerId,
      customer: reservation.customer,
      date: reservation.date,
      start_time: reservation.startTime,
      end_time: reservation.endTime,
      menu: reservation.menu,
      price: reservation.price,
      memo: reservation.memo,
      product: reservation.product,
      status: reservation.status,
      completed_at: reservation.completedAt ?? null,
    })
    .eq("id", id)
    .eq("shop_id", shopId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return {
    id: data.id,
    lane: data.lane,
    customerId: data.customer_id,
    customer: data.customer,
    date: data.date,
    startTime: data.start_time.slice(0, 5),
    endTime: data.end_time.slice(0, 5),
    menu: data.menu,
    price: data.price,
    memo: data.memo ?? "",
    product: data.product ?? "",
    status: data.status,
    completedAt: data.completed_at ?? null,
  };
}

export async function deleteReservation(id: number) {
  const shopId = await getCurrentShopId();

  const { error } = await supabase
    .from("reservations")
    .delete()
    .eq("id", id)
    .eq("shop_id", shopId);

  if (error) {
    throw error;
  }
}
export async function completeReservation(
  id: number
): Promise<Reservation> {
  const shopId = await getCurrentShopId();

  const { data, error } = await supabase
    .from("reservations")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("shop_id", shopId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return {
    id: data.id,
    lane: data.lane,
    customerId: data.customer_id,
    customer: data.customer,
    date: data.date,
    startTime: data.start_time.slice(0, 5),
    endTime: data.end_time.slice(0, 5),
    menu: data.menu,
    price: data.price,
    memo: data.memo ?? "",
    product: data.product ?? "",
    status: data.status,
    completedAt: data.completed_at ?? null,
  };
}
