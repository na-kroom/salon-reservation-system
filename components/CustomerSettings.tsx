import type { Page } from "@/types/Page";

type Props = {
  onNavigate: (page: Page) => void;
};

export default function CustomerSettings({ onNavigate }: Props) {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-900">
          顧客設定
        </h2>
        <button
          type="button"
          onClick={() => onNavigate("customer")}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
        >
          戻る
        </button>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => onNavigate("hidden-customers")}
          className="w-full rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:bg-slate-50"
        >
          <p className="font-medium text-slate-900">
            非表示顧客の管理
          </p>
          <p className="mt-1 text-sm text-slate-500">
            非表示にした顧客の確認と再表示を行います。
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate("customer-anonymization")}
          className="w-full rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:bg-slate-50"
        >
          <p className="font-medium text-slate-900">
            顧客データ管理
          </p>
          <p className="mt-1 text-sm text-slate-500">
            長期間来店していない顧客の確認と匿名化候補の管理を行います。
          </p>
        </button>
      </div>
    </div>
  );
}
