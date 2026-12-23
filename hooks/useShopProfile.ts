import { useEffect, useState } from "react";
import { getCurrentShop, getCurrentShopId } from "@/utils/shop";
import { supabase } from "@/utils/supabase";

/** 店舗情報の取得・編集・保存をまとめて扱う。 */
export function useShopProfile() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    const loadShop = async () => {
      try {
        const shop = await getCurrentShop();

        setName(shop.name);
        setPhone(shop.phone);
        setAddress(shop.address);
        setIsLoaded(true);
      } catch (error) {
        console.error("店舗情報の取得に失敗しました", error);
      }
    };

    loadShop();
  }, []);

  const save = async () => {
    try {
      const shopId = await getCurrentShopId();

      const { data, error } = await supabase
        .from("shops")
        .update({ name, phone, address })
        .eq("id", shopId)
        .select()
        .single();

      if (error) throw error;
      if (!data) throw new Error("店舗情報を更新できませんでした");

      alert("店舗情報を保存しました");
    } catch (error) {
      console.error("店舗情報の保存に失敗しました:", error);
      alert("店舗情報の保存に失敗しました。コンソールを確認してください。");
    }
  };

  return { isLoaded, name, setName, phone, setPhone, address, setAddress, save };
}
