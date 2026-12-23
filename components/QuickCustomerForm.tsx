"use client";

import { useState } from "react";
import type { Customer } from "@/types/Customer";
import { createCustomer } from "@/utils/customerApi";
import { normalizeCustomerName, normalizePhoneNumber } from "@/utils/customerFormat";

type Props = {
  onCreated: (customer: Customer) => void;
  onBack: () => void;
};

/** 予約の途中で、最低限の情報だけで顧客を仮登録する画面。 */
export default function QuickCustomerForm({ onCreated, onBack }: Props) {
  const [name, setName] = useState("");
  const [kana, setKana] = useState("");
  const [phone, setPhone] = useState("");
  const [memo, setMemo] = useState("");

  const handleSave = async () => {
    const normalizedName = normalizeCustomerName(name);
    if (!normalizedName) {
      alert("顧客名を入力してください。");
      return;
    }

    try {
      const created = await createCustomer({
        name: normalizedName,
        kana: normalizeCustomerName(kana),
        phone: normalizePhoneNumber(phone).trim(),
        memo: memo.trim(),
        isProvisional: true,
      });
      onCreated(created);
    } catch (error) {
      console.error("仮登録顧客の作成に失敗しました", error);
      alert("仮登録に失敗しました。データベースの設定を確認してください。");
    }
  };

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-slate-900">
        新規顧客の仮登録
      </h2>
      <p className="mt-2 text-sm text-slate-500">予約に必要な情報だけで登録できます。フリガナ・電話番号は後から追加できます。</p>
      <div className="mt-6 space-y-4">
        <div><label className="mb-1 block text-sm font-medium text-slate-700">顧客名 *</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="例：山田 花子" className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm" /></div>
        <div><label className="mb-1 block text-sm font-medium text-slate-700">フリガナ（任意）</label><input value={kana} onChange={(e) => setKana(e.target.value)} placeholder="例：ヤマダ ハナコ" className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm" /></div>
        <div><label className="mb-1 block text-sm font-medium text-slate-700">電話番号（任意）</label><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="電話番号" className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm" /></div>
        <div><label className="mb-1 block text-sm font-medium text-slate-700">メモ（任意）</label><textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={3} className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-sm" /></div>
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onBack} className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700">戻る</button>
        <button type="button" onClick={handleSave} className="rounded-xl bg-slate-800 px-5 py-3 text-sm font-semibold text-white">仮登録して予約に戻る</button>
      </div>
    </div>
  );
}
