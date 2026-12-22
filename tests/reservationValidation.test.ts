import { describe, expect, it } from "vitest";
import type { Reservation } from "@/types/Reservation";
import { isReservationOverlap } from "@/utils/reservationValidation";

const existing = {
  id: 1,
  date: "2026-01-10",
  lane: "A",
  startTime: "10:00",
  endTime: "11:00",
} as Reservation;

const check = (lane: string, startTime: string, endTime: string, excludeReservationId?: number) =>
  isReservationOverlap({
    reservations: [existing],
    date: "2026-01-10",
    lane,
    startTime,
    endTime,
    excludeReservationId,
  });

describe("予約の重複チェック", () => {
  it("同じレーンで時間が重なれば重複", () => {
    expect(check("A", "10:30", "11:30")).toBe(true);
  });

  it("前の予約の終了と同時に始まるのは重複しない", () => {
    expect(check("A", "11:00", "12:00")).toBe(false);
  });

  it("別のレーンは重複しない", () => {
    expect(check("B", "10:00", "11:00")).toBe(false);
  });

  it("編集中の予約自身は対象外", () => {
    expect(check("A", "10:00", "11:00", 1)).toBe(false);
  });
});