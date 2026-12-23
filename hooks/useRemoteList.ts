import { useCallback, useEffect, useState } from "react";

export type LoadStatus = "loading" | "ready" | "error";

/** 一覧データを取得し、読み込み中・成功・失敗の状態と一緒に返す。 */
export function useRemoteList<T>(fetchList: () => Promise<T[]>, label: string) {
  const [items, setItems] = useState<T[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isActive = true;

    fetchList()
      .then((data) => {
        if (!isActive) return;
        setItems(data);
        setStatus("ready");
      })
      .catch((error) => {
        console.error(`${label}の取得に失敗しました`, error);
        if (isActive) setStatus("error");
      });

    return () => {
      isActive = false;
    };
  }, [fetchList, label, attempt]);

  const reload = useCallback(() => {
    setStatus("loading");
    setAttempt((current) => current + 1);
  }, []);

  return { items, setItems, status, reload };
}
