import { useEffect, useState } from "react";
import type { Customer } from "@/types/Customer";
import { fetchCustomers } from "@/utils/customerApi";

export function useCustomers() {
  const [customers, setCustomers] =
    useState<Customer[]>([]);

  useEffect(() => {
    async function loadCustomers() {
      try {
        setCustomers(await fetchCustomers());
      } catch (error) {
        console.error("顧客データ取得失敗:", error);
      }
    }

    loadCustomers();
  }, []);

  return {
    customers,
    setCustomers,
  };
}