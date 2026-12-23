import { useState } from "react";
import type { Reservation } from "@/types/Reservation";
import type { Product, ProductCategory } from "@/types/Product";
import { deleteReservation, saveReservationItems, updateReservation, voidCheckout } from "@/utils/reservationApi";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  selectedReservation: Reservation | null;
  visitCount: number;
  totalSales: number;
  lastVisit: string;
  reservations: Reservation[];
  products: Product[];
  setDate: React.Dispatch<React.SetStateAction<Date>>;
  setStartTime: React.Dispatch<React.SetStateAction<string>>;
  setLane: React.Dispatch<React.SetStateAction<string>>;
  setDuration: React.Dispatch<React.SetStateAction<number>>;
  onOpenCustomerProfile: (customerId: number) => void;
    setSelectedReservation: React.Dispatch<
    React.SetStateAction<Reservation | null>
    >
    setEditingId: React.Dispatch<
    React.SetStateAction<number | null>
    >;

    setCustomerId: React.Dispatch<
    React.SetStateAction<number | null>
    >;

    setCustomer: React.Dispatch<
    React.SetStateAction<string>
    >;

    setPrice: React.Dispatch<
    React.SetStateAction<string>
    >;

    setMemo: React.Dispatch<
    React.SetStateAction<string>
    >;

    setIsModalOpen: React.Dispatch<
    React.SetStateAction<boolean>
    >;
    setReservations: React.Dispatch<
      React.SetStateAction<Reservation[]>
    >;
};

const VOID_REASONS = ["施術金額の間違い", "商品の間違い", "予約の選び間違い", "返金", "その他"];

export default function CustomerModal({
  isOpen,
  onClose,
  selectedReservation,
  setSelectedReservation,
  setEditingId,
  setCustomerId,
  setCustomer,
  setPrice,
  setMemo,
  setReservations,
  products,
  setDate,
  setStartTime,
  setLane,
  setDuration,
  onOpenCustomerProfile,
  setIsModalOpen
  }: Props) {
  const [prevReservation, setPrevReservation] = useState<Reservation | null>(null);
  const [inlinePrice, setInlinePrice] = useState("");
  const [voidReason, setVoidReason] = useState("");
  const [isVoiding, setIsVoiding] = useState(false);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [activeProductCategory, setActiveProductCategory] =
    useState<ProductCategory | "すべて">("すべて");
  // 商品IDごとの個数
  const [draftProducts, setDraftProducts] = useState<Map<number, number>>(new Map());

  const productCategories: Array<ProductCategory | "すべて"> = [
    "すべて",
    "スキンケア",
    "ヘアケア",
    "美容雑貨",
    "その他",
  ];

  // 表示する予約が変わったら、入力欄をその予約の内容にそろえる
  if (selectedReservation !== prevReservation) {
    setPrevReservation(selectedReservation);
    setVoidReason("");
    if (selectedReservation) {
      setDraftProducts(
        new Map(
          selectedReservation.items.flatMap((item) =>
            item.productId === null ? [] : [[item.productId, item.quantity] as const]
          )
        )
      );
      setInlinePrice(String(selectedReservation.price ?? 0));
    }
  }

  const selectedProducts = Array.from(draftProducts)
    .map(([productId, quantity]) => ({ product: products.find((item) => item.id === productId), quantity }))
    .filter((entry): entry is { product: Product; quantity: number } => Boolean(entry.product));
  const productTotal = selectedProducts.reduce(
    (sum, entry) => sum + (Number(entry.product.price) || 0) * entry.quantity,
    0
  );

  const visibleProducts = products.filter(
    (item) =>
      activeProductCategory === "すべて" ||
      item.category === activeProductCategory
  );

  // 商品の個数は編集中に保持し、「保存」で予約に反映する。
  const changeProductQuantity = (productId: number, delta: number) => {
    setDraftProducts((prev) => {
      const nextQuantity = Math.max(0, (prev.get(productId) ?? 0) + delta);
      const next = new Map(prev);
      if (nextQuantity === 0) next.delete(productId);
      else next.set(productId, nextQuantity);
      return next;
    });
  };

  const saveSelectedProducts = async () => {
    if (!selectedReservation) return;
    try {
      await saveReservationItems(
        selectedReservation.id,
        selectedProducts.map(({ product, quantity }) => ({ productId: product.id, quantity }))
      );
      const updated: Reservation = {
        ...selectedReservation,
        items: selectedProducts.map(({ product, quantity }) => ({
          productId: product.id,
          name: product.name,
          quantity,
        })),
      };
      setReservations((prev) => prev.map((item) => item.id === updated.id ? updated : item));
      setSelectedReservation(updated);
      setShowProductPicker(false);
      alert("商品を保存しました。");
    } catch (error) {
      console.error("商品の保存に失敗しました", error);
      alert("商品の保存に失敗しました。");
    }
  };

  const saveInlineAccounting = async () => {
    if (!selectedReservation) return;
    try {
      const updated = await updateReservation(selectedReservation.id, {
        ...selectedReservation,
        price: Number(inlinePrice) || 0,
      });
      setReservations((prev) =>
        prev.map((item) => item.id === updated.id ? updated : item)
      );
      setSelectedReservation(updated);
      alert("施術金額を保存しました。");
    } catch (error) {
      console.error("施術金額の保存に失敗しました", error);
      alert("施術金額の保存に失敗しました。");
    }
  };

  const handleVoidCheckout = async () => {
    if (!selectedReservation || !voidReason || isVoiding) return;
    if (!confirm("この会計を取り消して、予約を会計前に戻しますか？\n取り消した記録は残ります。")) return;

    setIsVoiding(true);
    try {
      const updated = await voidCheckout(selectedReservation.id, voidReason);
      setReservations((prev) => prev.map((item) => item.id === updated.id ? updated : item));
      setSelectedReservation(updated);
      alert("会計を取り消しました。会計画面からやり直せます。");
    } catch (error) {
      console.error("会計の取り消しに失敗しました", error);
      alert("会計の取り消しに失敗しました。画面を再読み込みして、予約の状態を確認してください。");
    } finally {
      setIsVoiding(false);
    }
  };

  if (!isOpen || !selectedReservation) return null;

  // 会計済みの予約は売上の根拠になるため、変更・削除させない
  const isCompleted = selectedReservation.status === "completed";

  // 会計済みは会計時の名前、会計前は現在の商品名で表示する
  const savedItems = selectedReservation.items.map((item) => ({
    ...item,
    label: isCompleted
      ? item.name
      : products.find((product) => product.id === item.productId)?.name ?? `${item.name}（削除済みの商品）`,
  }));
  const savedProductTotal =
    selectedReservation.productTotal ??
    selectedReservation.items.reduce((sum, item) => {
      const product = products.find((candidate) => candidate.id === item.productId);
      return sum + (Number(product?.price) || 0) * item.quantity;
    }, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="flex max-h-[85vh] w-[650px] flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold">予約詳細</h2>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                selectedReservation.status === "completed"
                  ? "bg-slate-200 text-slate-600"
                  : selectedReservation.status === "cancelled"
                  ? "bg-red-100 text-red-700"
                  : "bg-blue-100 text-blue-700"
              }`}
            >
              {selectedReservation.status === "completed"
                ? "会計済み"
                : selectedReservation.status === "cancelled"
                ? "キャンセル"
                : "予約中"}
            </span>
          </div>

          <button
            onClick={onClose}
            className="text-2xl text-gray-500 hover:text-black"
          >
            ×
          </button>
        </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        <div className="space-y-6">

        {/* 今回の予約 */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
          {/* 顧客名 */}
          <div className="mb-5 flex items-end justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500">顧客名</div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {selectedReservation.customer}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const id = selectedReservation.customerId;
                onClose();
                onOpenCustomerProfile(id);
              }}
              className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              顧客カルテ
            </button>
          </div>

          {/* 予約情報 */}
          <div className="mb-3 flex flex-wrap items-end gap-3">
            <div>
              <div className="text-xs text-slate-500">予約日</div>
              <div className="mt-1 font-medium text-slate-900">{selectedReservation.date}</div>
            </div>
            <div className="flex items-center gap-1.5 pb-0.5">
              <button
                type="button"
                disabled={selectedReservation.status === "cancelled" || isCompleted}
                onClick={async () => {
                  if (!confirm("この予約をキャンセルしますか？")) return;
                  try {
                    const updated = await updateReservation(selectedReservation.id, {
                      ...selectedReservation,
                      status: "cancelled",
                    });
                    setReservations((prev) => prev.map((item) => item.id === updated.id ? updated : item));
                    setSelectedReservation(updated);
                  } catch (error) {
                    console.error("予約キャンセルに失敗しました", error);
                    alert("予約キャンセルに失敗しました。");
                  }
                }}
                className="rounded-md border border-orange-200 px-2 py-1 text-xs text-orange-700 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                キャンセル
              </button>
              <button
                type="button"
                disabled={isCompleted}
                onClick={async () => {
                  if (selectedReservation.voidedSales.length > 0) {
                    alert("会計を取り消した記録があるため削除できません。不要な場合は「キャンセル」にしてください。");
                    return;
                  }
                  if (!confirm("この予約を削除しますか？")) return;
                  try {
                    await deleteReservation(selectedReservation.id);
                    setReservations((prev) => prev.filter((item) => item.id !== selectedReservation.id));
                    setSelectedReservation(null);
                    onClose();
                  } catch (error) {
                    console.error("予約削除に失敗しました", error);
                    alert("予約削除に失敗しました。");
                  }
                }}
                className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                削除
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">

            <div>
              <div className="text-xs text-slate-500">
                時間
              </div>

              <div className="mt-1 font-medium text-slate-900">
                {selectedReservation.startTime} -{" "}
                {selectedReservation.endTime}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">
                レーン
              </div>

              <div className="mt-1 font-medium text-slate-900">
                {selectedReservation.lane}レーン
              </div>
            </div>

          </div>

          {/* メモ */}
          {selectedReservation.memo && (
            <div className="mt-5 border-t border-slate-200 pt-4">
              <div className="text-xs text-slate-500">
                メモ
              </div>

              <div className="mt-1 text-sm text-slate-700">
                {selectedReservation.memo}
              </div>
            </div>
          )}
        <div className="mb-4 flex justify-end">
          <button
            type="button"
            disabled={isCompleted}
            onClick={() => {
              if (!selectedReservation) return;

              setEditingId(selectedReservation.id);
              setCustomerId(selectedReservation.customerId);
              setCustomer(selectedReservation.customer);
              setPrice(String(selectedReservation.price));
              setMemo(selectedReservation.memo);
              const [year, month, day] = selectedReservation.date.split("-").map(Number);
              setDate(new Date(year, month - 1, day));
              setStartTime(selectedReservation.startTime);
              setLane(selectedReservation.lane);
              const [startHour, startMinute] = selectedReservation.startTime.split(":").map(Number);
              const [endHour, endMinute] = selectedReservation.endTime.split(":").map(Number);
              setDuration((endHour * 60 + endMinute) - (startHour * 60 + startMinute));

              setIsModalOpen(true);
              onClose();
            }}
             className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
            予約編集
          </button>
        </div>
        </div>



        {/* 商品と施術金額は別々に管理 */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="mb-4 text-sm font-semibold text-slate-900">商品</h3>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              {savedItems.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {savedItems.map((item) => (
                    <span key={`${item.productId}-${item.name}`} className="rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700">
                      {item.label} × {item.quantity}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">商品を選択してください</p>
              )}
              <p className="mt-2 text-sm font-semibold text-slate-800">
                商品合計：¥{savedProductTotal.toLocaleString()}
              </p>
            </div>

            <button
              type="button"
              disabled={isCompleted}
              onClick={() => setShowProductPicker(true)}
              className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              商品を追加・変更
            </button>
          </div>

          <div className="mt-5 border-t border-slate-200 pt-4">
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              施術金額
            </label>
            <input
              type="number"
              min="0"
              disabled={isCompleted}
              value={inlinePrice}
              onChange={(event) => setInlinePrice(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={isCompleted}
              onClick={saveInlineAccounting}
              className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              施術金額を保存
            </button>
          </div>
        </div>

        {isCompleted && selectedReservation.productTotal !== null && (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-900">会計の取り消し</h3>
            <p className="mt-1 text-xs text-slate-500">
              会計を間違えたときに使います。予約が会計前に戻り、内容を直して会計し直せます。
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select
                aria-label="取り消しの理由"
                value={voidReason}
                onChange={(event) => setVoidReason(event.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              >
                <option value="">理由を選択してください</option>
                {VOID_REASONS.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
              </select>
              <button
                type="button"
                disabled={!voidReason || isVoiding}
                onClick={handleVoidCheckout}
                className="shrink-0 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isVoiding ? "処理中..." : "会計を取り消す"}
              </button>
            </div>
          </div>
        )}

        {selectedReservation.voidedSales.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="mb-2 text-sm font-semibold text-slate-900">取り消した会計の記録</h3>
            <ul className="space-y-1 text-sm text-slate-600">
              {selectedReservation.voidedSales.map((sale) => (
                <li key={sale.id}>
                  {new Date(sale.voidedAt).toLocaleString("ja-JP", { dateStyle: "short", timeStyle: "short" })}　¥{sale.total.toLocaleString()}　{sale.reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        {showProductPicker && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4 py-6">
            <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                <h3 className="text-lg font-bold text-slate-900">商品を追加</h3>
                <button
                  type="button"
                  onClick={() => setShowProductPicker(false)}
                  className="text-2xl text-slate-500 hover:text-slate-900"
                  aria-label="閉じる"
                >
                  ×
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
                <div className="mb-5 flex flex-wrap gap-2">
                  {productCategories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setActiveProductCategory(category)}
                      className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                        activeProductCategory === category
                          ? "bg-slate-800 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200">
                  {visibleProducts.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-slate-500">
                      該当する商品がありません
                    </p>
                  ) : (
                    visibleProducts.map((item) => {
                      const quantity = draftProducts.get(item.id) ?? 0;
                      return (
                        <div key={item.id} className="flex w-full items-center justify-between gap-4 border-b border-slate-100 bg-white px-4 py-4 last:border-b-0">
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-slate-900">{item.name}</span>
                            <span className="mt-1 block text-sm text-slate-500">¥{Number(item.price || 0).toLocaleString()}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-3">
                            <button type="button" onClick={() => changeProductQuantity(item.id, -1)} disabled={quantity === 0} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-lg text-slate-600 disabled:opacity-30" aria-label={`${item.name}を1個減らす`}>−</button>
                            <span className="min-w-5 text-center text-sm font-semibold">{quantity}</span>
                            <button type="button" onClick={() => changeProductQuantity(item.id, 1)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-lg text-slate-600" aria-label={`${item.name}を1個増やす`}>+</button>
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-800">
                      選択商品：{selectedProducts.reduce((sum, entry) => sum + entry.quantity, 0)}点
                    </span>
                    <span className="text-base font-bold text-slate-900">
                      商品合計：¥{productTotal.toLocaleString()}
                    </span>
                  </div>
                  {selectedProducts.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {selectedProducts.map(({ product, quantity }) => (
                        <span key={product.id} className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700">
                          {product.name} × {quantity}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-4">
                <button
                  type="button"
                  onClick={saveSelectedProducts}
                  className="rounded-lg bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
                >
                  保存
                </button>
              </div>
            </div>
          </div>
        )}

        </div>

      </div>
    </div>
    </div>
  );
}