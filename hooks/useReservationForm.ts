import { useState, type Dispatch, type SetStateAction } from "react";
import type { Customer } from "@/types/Customer";
import type { Reservation } from "@/types/Reservation";
import { formatLocalDate } from "@/utils/date";
import { createReservation, updateReservation } from "@/utils/reservationApi";
import { isReservationOverlap } from "@/utils/reservationValidation";
import { calculateEndTime, timeToMinutes } from "@/utils/time";

type Params = {
  reservations: Reservation[];
  setReservations: Dispatch<SetStateAction<Reservation[]>>;
  // 予約表で表示している日付と共有する
  date: Date;
  setDate: Dispatch<SetStateAction<Date>>;
};

/** 予約フォームの入力内容と、登録・編集の処理をまとめて扱う。 */
export function useReservationForm({ reservations, setReservations, date, setDate }: Params) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [customer, setCustomer] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [duration, setDuration] = useState(60);
  const [lane, setLane] = useState("A");
  const [memo, setMemo] = useState("");

  const endTime = calculateEndTime(startTime, duration);

  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);

  const selectCustomer = (selected: Customer) => {
    setCustomer(selected.name);
    setCustomerId(selected.id);
  };

  // 前回の編集内容が残っていると別の予約を上書きしてしまうため、新規登録の前に必ず初期化する
  const reset = () => {
    setEditingId(null);
    setCustomerId(null);
    setCustomer("");
    setMemo("");
    setDuration(60);
  };

  const openNew = () => {
    reset();
    open();
  };

  const openWithCustomer = (selected: Customer) => {
    reset();
    selectCustomer(selected);
    setDate(new Date());
    setStartTime("10:00");
    open();
  };

  const openEdit = (reservation: Reservation) => {
    const [year, month, day] = reservation.date.split("-").map(Number);

    setEditingId(reservation.id);
    setCustomerId(reservation.customerId);
    setCustomer(reservation.customer);
    setMemo(reservation.memo);
    setDate(new Date(year, month - 1, day));
    setStartTime(reservation.startTime);
    setLane(reservation.lane);
    setDuration(timeToMinutes(reservation.endTime) - timeToMinutes(reservation.startTime));
    open();
  };

  const submit = async () => {
    const editing = reservations.find((item) => item.id === editingId);

    // 会計済みの予約は売上の根拠になるため、変更させない
    if (editing?.status === "completed") {
      alert("会計済みの予約は編集できません。");
      return;
    }

    if (!customer || customerId === null) {
      alert("顧客を一覧から選択するか、新規顧客を仮登録してください。");
      return;
    }

    const selectedDate = formatLocalDate(date);

    const isDuplicate = isReservationOverlap({
      reservations: reservations.filter((item) => item.status !== "cancelled"),
      date: selectedDate,
      lane,
      startTime,
      endTime,
      excludeReservationId: editingId ?? undefined,
    });

    if (isDuplicate) {
      alert("この時間・レーンには既に予約があります。");
      return;
    }

    const input = {
      customerId,
      customer,
      lane,
      date: selectedDate,
      startTime,
      endTime,
      // 施術内容はメモに入力する。過去の予約に入っているメニューは残す
      menu: editing?.menu ?? "",
      price: editing?.price ?? 0,
      memo,
      status: editing?.status ?? "reserved",
      completedAt: editing?.completedAt ?? null,
    };

    if (editingId !== null) {
      try {
        const updated = await updateReservation(editingId, input);
        setReservations((prev) => prev.map((item) => (item.id === editingId ? updated : item)));
      } catch (error) {
        console.error("予約編集に失敗しました", error);
        alert("予約編集に失敗しました。");
        return;
      }

      setEditingId(null);
      setCustomerId(null);
      setCustomer("");
      close();
      return;
    }

    try {
      const created = await createReservation(input);
      setReservations((prev) => [...prev, created]);
      close();
    } catch (error) {
      console.error("予約登録に失敗しました", error);
      alert("予約登録に失敗しました。");
    }
  };

  return {
    isOpen, open, close, openNew, openWithCustomer, openEdit, selectCustomer, submit,
    isEditing: editingId !== null,
    customerId, setCustomerId,
    customer, setCustomer,
    startTime, setStartTime,
    duration, setDuration,
    endTime,
    lane, setLane,
    memo, setMemo,
  };
}
