
import { useRemoteList } from "@/hooks/useRemoteList";
import { fetchReservations } from "@/utils/reservationApi";

export function useReservations() {
  const { items, setItems, status, reload } = useRemoteList(fetchReservations, "予約");

  return { reservations: items, setReservations: setItems, status, reload };
}
