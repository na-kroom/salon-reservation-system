import type { SalesRecord } from "@/utils/sales";
import { formatLocalDate } from "@/utils/date";

const DAYS = 7;

export default function SalesChart({ sales }: { sales: SalesRecord[] }) {
  const today = new Date();

  // 今日を含む直近7日分の売上を日ごとに合計する
  const days = Array.from({ length: DAYS }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (DAYS - 1 - i));
    const key = formatLocalDate(date);
    const total = sales
      .filter((sale) => formatLocalDate(new Date(sale.created_at)) === key)
      .reduce((sum, sale) => sum + sale.total, 0);
    return { key, label: `${date.getMonth() + 1}/${date.getDate()}`, total };
  });

  const max = Math.max(1, ...days.map((day) => day.total));

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">直近7日間の売上（税込）</h3>
      <div className="mt-4 flex items-end gap-3">
        {days.map((day) => (
          <div key={day.key} className="flex flex-1 flex-col items-center gap-2">
            <span className="text-xs text-slate-600">¥{day.total.toLocaleString()}</span>
            <div className="flex h-40 w-full items-end">
              <div className="w-full rounded-t-md bg-slate-700" style={{ height: `${(day.total / max) * 100}%` }} />
            </div>
            <span className="text-xs text-slate-500">{day.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}