import { describe, expect, it } from "vitest";
import type { Product } from "@/types/Product";
import { calculateCheckoutTotals, toCheckoutProducts } from "@/utils/checkout";

describe("会計金額の計算", () => {
  it("施術料金と商品（単価×数量）の合計に10%の消費税を加える", () => {
    expect(
      calculateCheckoutTotals(5000, [
        { price: 2000, quantity: 2 },
        { price: 500, quantity: 1 },
      ])
    ).toEqual({ productTotal: 4500, tax: 950, total: 10450 });
  });

  it("商品がなければ施術料金だけで計算する", () => {
    expect(calculateCheckoutTotals(3000, [])).toEqual({ productTotal: 0, tax: 300, total: 3300 });
  });

  it("消費税の1円未満は切り捨てる", () => {
    expect(calculateCheckoutTotals(1999, []).tax).toBe(199);
    expect(calculateCheckoutTotals(9, []).tax).toBe(0);
  });

  it("施術と商品を合算してから税を切り捨てる", () => {
    // 別々に切り捨てると 0 + 0 = 0円になり、DBの計算とずれる
    expect(calculateCheckoutTotals(5, [{ price: 5, quantity: 1 }]).tax).toBe(1);
  });
});

describe("予約の商品を会計に引き継ぐ", () => {
  const products: Product[] = [{ id: 1, name: "新しい名前", price: 1200, category: "ヘアケア" }];

  it("商品名が変わっても、IDで現在の名前と価格を使う", () => {
    expect(toCheckoutProducts([{ productId: 1, name: "古い名前", quantity: 2 }], products)).toEqual({
      items: [{ id: 1, name: "新しい名前", price: 1200, quantity: 2 }],
      missingNames: [],
    });
  });

  it("マスタから削除された商品は、会計に入れず名前を知らせる", () => {
    expect(toCheckoutProducts([{ productId: null, name: "廃番品", quantity: 1 }], products)).toEqual({
      items: [],
      missingNames: ["廃番品"],
    });
  });
});
