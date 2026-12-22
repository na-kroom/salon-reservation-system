import { supabase } from "@/utils/supabase";
import { getCurrentShopId } from "@/utils/shop";
import { formatLocalDate } from "@/utils/date";
import { fetchAll } from "./fetchAll";

export type SalesRecord = {
  total: number;
  created_at: string;
};

/** 現在の店舗の会計済み売上を取得する。 */
export async function fetchSales(): Promise<SalesRecord[]> {
  const shopId = await getCurrentShopId();

    const data = await fetchAll((from, to) =>
    supabase
      .from("sales")
      .select("total, created_at")
      .eq("shop_id", shopId)
      .order("id")
      .range(from, to)
  );

  return (data ?? []).map((sale) => ({
    total: Number(sale.total) || 0,
    created_at: sale.created_at,
  }));
}

/** 会計日時が今日の売上合計（税込）を返す。 */
export const calculateTodaySales = (
  sales: SalesRecord[],
  date: Date
): number => {
  const today = formatLocalDate(date);

  return sales
    .filter((sale) => formatLocalDate(new Date(sale.created_at)) === today)
    .reduce((sum, sale) => sum + sale.total, 0);
};

/** 会計日時が指定月の売上合計（税込）を返す。 */
export const calculateMonthlySales = (
  sales: SalesRecord[],
  date: Date
): number => {
  const year = date.getFullYear();
  const month = date.getMonth();

  return sales
    .filter((sale) => {
      const createdAt = new Date(sale.created_at);
      return (
        createdAt.getFullYear() === year &&
        createdAt.getMonth() === month
      );
    })
    .reduce((sum, sale) => sum + sale.total, 0);
};
