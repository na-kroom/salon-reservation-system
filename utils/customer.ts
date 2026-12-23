import type { Reservation } from "@/types/Reservation";

// 同姓同名を区別するため、顧客IDで照合する
const getCompletedReservations = (
  reservations: Reservation[],
  customerId: number
) =>
  reservations.filter(
    (r) => r.customerId === customerId && r.status === "completed"
  );

export const getVisitCount = (
  reservations: Reservation[],
  customerId: number
) => getCompletedReservations(reservations, customerId).length;

export const getTotalSales = (
  reservations: Reservation[],
  customerId: number
) =>
  getCompletedReservations(reservations, customerId).reduce(
    (sum, r) => sum + r.price,
    0
  );

export const getLastVisit = (
  reservations: Reservation[],
  customerId: number
): string => {
  const completedReservations = reservations
    .filter(
      (reservation) =>
        reservation.customerId === customerId &&
        reservation.status === "completed"
    )
    // 会計が後日になることもあるため、会計日時ではなく予約日を来店日とする
    .map((reservation) => ({ visitDate: reservation.date }))
    .sort(
      (a, b) =>
        new Date(b.visitDate).getTime() -
        new Date(a.visitDate).getTime()
    );

  return completedReservations[0]?.visitDate ?? "-";
};

// 施術内容はメモに入力する運用のため、メモを優先して表示する
export const getTreatmentLabel = (
  reservation: Pick<Reservation, "memo" | "menu">
): string => reservation.memo.trim() || reservation.menu || "施術内容 未入力";
