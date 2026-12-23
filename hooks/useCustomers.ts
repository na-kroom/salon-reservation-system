import { useRemoteList } from "@/hooks/useRemoteList";
import { fetchCustomers } from "@/utils/customerApi";

export function useCustomers() {
  const { items, setItems, status, reload } = useRemoteList(fetchCustomers, "顧客");

  return { customers: items, setCustomers: setItems, status, reload };
}
