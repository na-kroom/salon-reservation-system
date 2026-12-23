import type { Product } from "@/types/Product";
import type { ReservationItem } from "@/types/Reservation";

export type CheckoutProduct = {
  id: number;
  name: string;
  price: number;
  quantity: number;
};

/** 予約に登録されている商品を、現在の商品名・価格で会計画面用のデータに変換する。 */
export function toCheckoutProducts(
  reservationItems: ReservationItem[],
  products: Product[]
): { items: CheckoutProduct[]; missingNames: string[] } {
  const items: CheckoutProduct[] = [];
  const missingNames: string[] = [];

  reservationItems.forEach((item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    if (!product) {
      missingNames.push(item.name);
      return;
    }
    items.push({
      id: product.id,
      name: product.name,
      price: Number(product.price) || 0,
      quantity: item.quantity,
    });
  });

  return { items, missingNames };
}

/**
 * 会計画面に表示する金額を計算する。消費税10%は1円未満を切り捨てる。
 * 保存される金額はDBの complete_checkout が計算するため、計算方法を必ずそろえる。
 */
export function calculateCheckoutTotals(
  servicePrice: number,
  products: Pick<CheckoutProduct, "price" | "quantity">[]
) {
  const productTotal = products.reduce(
    (sum, product) => sum + product.price * product.quantity,
    0
  );
  const subtotal = servicePrice + productTotal;
  // 0.1を掛けると小数の誤差が出ることがあるため、10で割る
  const tax = Math.floor(subtotal / 10);

  return { productTotal, tax, total: subtotal + tax };
}
