import { useEffect, useState } from "react";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { supabase } from "@/utils/supabase";

/** ログインを確認し、未ログインならログイン画面へ移動する。確認が済んだら true を返す。 */
export function useAuthCheck(): boolean {
  const [isAuthChecked, setIsAuthChecked] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      const { data, error } = await supabase.auth.getUser();

      // 通信エラーのときはログアウト扱いにせず、読み込み失敗として表示する
      if (!data.user && !isAuthRetryableFetchError(error)) {
        window.location.href = "/login";
        return;
      }
      setIsAuthChecked(true);
    };

    checkUser();
  }, []);

  return isAuthChecked;
}
