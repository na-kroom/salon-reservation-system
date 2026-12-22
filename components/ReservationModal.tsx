"use client";

import React, { useMemo, useState } from "react";
import type { Product } from "@/types/Product";
import type { Customer } from "@/types/Customer";

type Props = {
  isOpen: boolean;
  customer: string;
  setCustomer: React.Dispatch<React.SetStateAction<string>>;
  customerId: number | null;
  setCustomerId: React.Dispatch<React.SetStateAction<number | null>>;
  date: Date;
  setDate: React.Dispatch<React.SetStateAction<Date>>;
  startTime: string;
  setStartTime: React.Dispatch<React.SetStateAction<string>>;
  times: string[];
  lane: string;
  setLane: React.Dispatch<React.SetStateAction<string>>;
  menu: string;
  setMenu: React.Dispatch<React.SetStateAction<string>>;
  duration: number;
  setDuration: React.Dispatch<React.SetStateAction<number>>;
  endTime: string;
  memo: string;
  setMemo: React.Dispatch<React.SetStateAction<string>>;
  price: string;
  setPrice: React.Dispatch<React.SetStateAction<string>>;
  onSubmit: () => Promise<void>;
  products: Product[];
  selectedProductId: string;
  setSelectedProductId: React.Dispatch<React.SetStateAction<string>>;
  product: string;
  setProduct: React.Dispatch<React.SetStateAction<string>>;
  customers: Customer[];
  onClose: () => void;
  onCreateNewCustomer: () => void;
  isEditing?: boolean;
};

// 全角・半角、ひらがな・カタカナの違いを吸収して検索する。
const normalizeSearchText = (value: string): string =>
  value
    .normalize("NFKC")
    .toLocaleLowerCase("ja")
    .replace(/[\u30A1-\u30F6]/g, (char) =>
      String.fromCharCode(char.charCodeAt(0) - 0x60)
    )
    .replace(/[\s　]/g, "")
    .trim();

export default function ReservationModal({
  isOpen,
  customer,
  setCustomer,
  customerId,
  setCustomerId,
  date,
  setDate,
  startTime,
  setStartTime,
  times,
  lane,
  setLane,
  menu,
  setMenu,
  duration,
  setDuration,
  endTime,
  memo,
  setMemo,
  price,
  setPrice,
  onSubmit,
  products,
  selectedProductId,
  setSelectedProductId,
  product,
  setProduct,
  customers,
  onClose,
  onCreateNewCustomer,
  isEditing = false,
}: Props) {
  const [customerSearch, setCustomerSearch] = useState(customer);
  const [isCustomerListOpen, setIsCustomerListOpen] = useState(false);

  // 選択中の顧客が変わったら、検索欄をそろえる
  const [prevSync, setPrevSync] = useState({ isOpen, customerId, customer, customers });
  if (
    prevSync.isOpen !== isOpen ||
    prevSync.customerId !== customerId ||
    prevSync.customer !== customer ||
    prevSync.customers !== customers
  ) {
    setPrevSync({ isOpen, customerId, customer, customers });
    if (!isOpen) {
      setIsCustomerListOpen(false);
    } else {
      const selectedCustomer = customers.find((item) => item.id === customerId);
      setCustomerSearch(selectedCustomer?.name ?? customer);
    }
  }

  const filteredCustomers = useMemo(() => {
    const keyword = normalizeSearchText(customerSearch);

    if (!keyword) return [];

    return customers
      .filter((item) => {
        if (item.isArchived || item.name === "削除済み顧客") return false;

        const name = normalizeSearchText(item.name);
        const kana = normalizeSearchText(item.kana ?? "");

        return name.includes(keyword) || kana.includes(keyword);
      })
      .slice(0, 30);
  }, [customers, customerSearch]);

  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  // 保存が終わるまでボタンを押せなくして、二度押しを防ぐ
  const handleSubmit = async () => {
    setIsSaving(true);
    try {
      await onSubmit();
    } finally {
      setIsSaving(false);
    }
  };

  const handleCustomerSearch = (value: string) => {
    setCustomerSearch(value);
    // 入力中の文字が上書きされないように、選択解除後の値を記録しておく
    setPrevSync({ isOpen, customerId: null, customer: "", customers });
    setCustomerId(null);
    setCustomer("");
    setIsCustomerListOpen(true);
  };

  const handleCustomerSelect = (selected: Customer) => {
    setCustomerId(selected.id);
    setCustomer(selected.name);
    setCustomerSearch(selected.name);
    setIsCustomerListOpen(false);
  };

  const handleProductChange = (value: string) => {
    setSelectedProductId(value);
    const selected = products.find((item) => String(item.id) === value);
    if (!selected) {
      setProduct("");
      return;
    }
    setProduct(selected.name);
    if ("price" in selected && selected.price !== undefined) {
      setPrice(String(selected.price));
    }
  };

  const dateValue = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 px-4 py-6">
      <div className="max-h-full w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">{isEditing ? "予約編集" : "予約登録"}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-slate-500 hover:bg-slate-100"
            aria-label="閉じる"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">顧客 *</label>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(event) => handleCustomerSearch(event.target.value)}
                  onFocus={() => setIsCustomerListOpen(Boolean(normalizeSearchText(customerSearch)))}
                  placeholder="顧客名・フリガナで検索"
                  autoComplete="off"
                  className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm"
                  role="combobox"
                  aria-expanded={isCustomerListOpen}
                  aria-controls="reservation-customer-options"
                  aria-autocomplete="list"
                />

                {isCustomerListOpen && (
                  <div
                    id="reservation-customer-options"
                    role="listbox"
                    className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg"
                  >
                    {filteredCustomers.length > 0 ? (
                      filteredCustomers.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={customerId === item.id}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => handleCustomerSelect(item)}
                          className="block w-full border-b border-slate-100 px-3 py-3 text-left text-sm last:border-b-0 hover:bg-slate-50"
                        >
                          <span className="block font-medium text-slate-900">
                            {item.name}{item.isProvisional ? "（仮登録）" : ""}
                          </span>
                          {item.kana && (
                            <span className="mt-0.5 block text-xs text-slate-500">
                              {item.kana}
                            </span>
                          )}
                        </button>
                      ))
                    ) : (
                      <p className="px-3 py-4 text-sm text-slate-500">
                        該当する顧客が見つかりません
                      </p>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onCreateNewCustomer}
                className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
              >
                新規顧客
              </button>
            </div>
            {customerId !== null && customer && (
              <p className="mt-1 text-xs text-slate-500">選択中：{customer}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">予約日</label>
            <input
              type="date"
              value={dateValue}
              onChange={(event) => {
                if (!event.target.value) return;
                const [year, month, day] = event.target.value.split("-").map(Number);
                setDate(new Date(year, month - 1, day));
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">開始時間</label>
              <select
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm"
              >
                {times.map((time) => <option key={time} value={time}>{time}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">所要時間</label>
              <select
                value={duration}
                onChange={(event) => setDuration(Number(event.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm"
              >
                {[30, 60, 90, 120, 150, 180, 210, 240].map((value) => (
                  <option key={value} value={value}>{value}分</option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-500">終了予定：{endTime}</p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">レーン</label>
            <select
              value={lane}
              onChange={(event) => setLane(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm"
            >
              {["A", "B", "C", "D"].map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </div>



          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">メモ</label>
            <div className="mb-2 flex flex-wrap gap-2">
              {["カット", "カラー", "縮毛矯正", "トリートメント", "パーマ", "ヘッドスパ", "リタッチ"].map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => {
                    setMemo((current) => current.trim() ? `${current.trim()}・${word}` : word);
                    setMenu(word);
                  }}
                  className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  {word}
                </button>
              ))}
            </div>
            <textarea
              value={memo}
              onChange={(event) => setMemo(event.target.value)}
              rows={3}
              className="w-full resize-none rounded-lg border border-slate-300 px-3 py-3 text-sm"
              placeholder="予約に関するメモ・施術メニューなど"
            />
          </div>

        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!customerId || isSaving}
            className="rounded-lg bg-slate-800 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? "保存中..." : isEditing ? "予約を更新" : "予約を登録"}
          </button>
        </div>
      </div>
    </div>
  );
}
