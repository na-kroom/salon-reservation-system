import type { useShopProfile } from "@/hooks/useShopProfile";

type Props = {
  shop: ReturnType<typeof useShopProfile>;
};

export default function ShopProfile({ shop }: Props) {
  return (
    <div className="mx-auto max-w-3xl">

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">
          店舗情報
        </h3>

        <div className="mt-6 space-y-5">
          <div>
            <label className="text-sm font-medium text-slate-700">
              店舗名
            </label>

          <input
            type="text"
            value={shop.name}
            onChange={(e) => shop.setName(e.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
          />
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700">
              電話番号
            </label>
          <input
            type="text"
            value={shop.phone}
            onChange={(e) => shop.setPhone(e.target.value)}
            placeholder="電話番号を入力"
            className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
          />
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700">
              住所
            </label>

            <input
              type="text"
              value={shop.address}
              onChange={(e) => shop.setAddress(e.target.value)}
              placeholder="住所を入力"
              className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
            />
          </div>
          <button
            type="button"
            onClick={shop.save}
            disabled={!shop.isLoaded}
            className="rounded-lg bg-slate-800 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            保存
          </button>
          {!shop.isLoaded && (
            <p className="text-sm text-red-700">
              店舗情報を読み込めていません。空の内容で上書きしないよう、保存を止めています。画面を再読み込みしてください。
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
