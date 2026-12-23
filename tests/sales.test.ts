import { describe, expect, it, vi } from "vitest";
import { calculateMonthlySales, calculateTodaySales } from "@/utils/sales";

// 集計の計算だけを確認するため、Supabaseには接続しない
vi.mock("@/utils/supabase", () => ({ supabase: {} }));

const sales = [
  { total: 1000, sales_date: "2026-11-30" },
  { total: 2000, sales_date: "2026-12-01" },
  { total: 3000, sales_date: "2026-12-23" },
  { total: 4000, sales_date: "2026-12-23" },
  { total: 5000, sales_date: "2025-12-23" },
];

describe("売上の集計", () => {
  it("今日の売上は、同じ日付の分だけを合計する", () => {
    expect(calculateTodaySales(sales, new Date(2026, 11, 23))).toBe(7000);
  });

  it("売上がない日は0円になる", () => {
    expect(calculateTodaySales(sales, new Date(2026, 11, 24))).toBe(0);
  });

  it("月間売上に、前月や前年の同じ月を含めない", () => {
    expect(calculateMonthlySales(sales, new Date(2026, 11, 31))).toBe(9000);
  });

  it("深夜0時台でも、日付がずれない", () => {
    expect(calculateTodaySales(sales, new Date(2026, 11, 23, 0, 5))).toBe(7000);
  });
});
