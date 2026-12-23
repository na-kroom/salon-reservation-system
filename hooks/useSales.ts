import { useCallback, useEffect, useState } from "react";
import type { LoadStatus } from "@/hooks/useRemoteList";
import { fetchSales, type SalesRecord } from "@/utils/sales";

/** 売上を取得する。会計後の金額を反映するため、isVisible が true になるたびに取り直す。 */
export function useSales(isVisible: boolean) {
  const [sales, setSales] = useState<SalesRecord[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isVisible) return;

    let isActive = true;

    const loadSales = async () => {
      try {
        const records = await fetchSales();
        if (isActive) {
          setSales(records);
          setStatus("ready");
        }
      } catch (error) {
        console.error("売上データの取得に失敗しました", error);
        if (isActive) setStatus("error");
      }
    };

    loadSales();

    return () => {
      isActive = false;
    };
  }, [isVisible, attempt]);

  const reload = useCallback(() => {
    setStatus("loading");
    setAttempt((current) => current + 1);
  }, []);

  return { sales, status, reload };
}
