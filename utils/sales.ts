import { supabase } from "@/utils/supabase";
import { getCurrentShopId } from "@/utils/shop";
import { formatLocalDate } from "@/utils/date";
import { fetchAll } from "./fetchAll";

export type SalesRecord = {
  total: number;
  // 来店した日（YYYY-MM-DD）
  sales_date: string;
};

/** 現在の店舗の会計済み売上を取得する。取り消した会計は含めない。 */
export async function fetchSales(): Promise<SalesRecord[]> {
  const shopId = await getCurrentShopId();

    const data = await fetchAll((from, to) =>
    supabase
      .from("sales")
      .select("total, sales_date")
      .eq("shop_id", shopId)
      .is("voided_at", null)
      .order("id")
      .range(from, to)
  );

  return (data ?? []).map((sale) => ({
    total: Number(sale.total) || 0,
    sales_date: sale.sales_date,
  }));
}

/** 売上日が今日の売上合計（税込）を返す。 */
export const calculateTodaySales = (
  sales: SalesRecord[],
  date: Date
): number => {
  const today = formatLocalDate(date);

  return sales
    .filter((sale) => sale.sales_date === today)
    .reduce((sum, sale) => sum + sale.total, 0);
};

/** 売上日が指定月の売上合計（税込）を返す。 */
export const calculateMonthlySales = (
  sales: SalesRecord[],
  date: Date
): number => {
  const month = formatLocalDate(date).slice(0, 7);

  return sales
    .filter((sale) => sale.sales_date.startsWith(month))
    .reduce((sum, sale) => sum + sale.total, 0);
};
