"use client";

import { useEffect, useRef, useState } from "react";
import type { Page } from "@/types/Page";
import { supabase } from "@/utils/supabase";

type Props = {
  shopName: string;
  currentPage: Page;
  onNavigate: (page: Page) => void;
};

export default function AppHeader({ shopName, currentPage, onNavigate }: Props) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isShopMenuOpen, setIsShopMenuOpen] = useState(false);
  const settingsMenuRef = useRef<HTMLDivElement>(null);
  const shopMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: PointerEvent) => {
      const target = event.target as Node;

      if (settingsMenuRef.current && !settingsMenuRef.current.contains(target)) {
        setIsMenuOpen(false);
      }
      if (shopMenuRef.current && !shopMenuRef.current.contains(target)) {
        setIsShopMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        setIsShopMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleLogout = async () => {
    if (!window.confirm("ログアウトしてもよろしいですか？")) return;
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <div className="mx-auto flex min-h-[88px] max-w-[1440px] items-center justify-between gap-6 px-6 lg:px-10">
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="flex shrink-0 items-center gap-3 text-left"
          aria-label="ダッシュボードへ"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="6" cy="6" r="3" />
              <circle cx="6" cy="18" r="3" />
              <path d="M8.2 8.2 20 20M8.2 15.8 20 4M14.5 9.5l2-2" />
            </svg>
          </span>
          <span>
            <span className="block text-xl font-bold tracking-tight text-slate-900">{shopName || "○○美容室"}</span>
            <span className="mt-0.5 block text-xs text-slate-500">美容室管理システム</span>
          </span>
        </button>

        <nav className="flex min-w-0 flex-1 items-center justify-center gap-1 lg:gap-2" aria-label="メインナビゲーション">
          {([
            { id: "home", label: "ダッシュボード", icon: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></> },
            { id: "reservation", label: "予約管理", icon: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></> },
            { id: "customer", label: "顧客管理", icon: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></> },
            { id: "product", label: "商品管理", icon: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 8 9 5 9-5M3 8v9l9 5 9-5V8M12 13v9" /></> },
            { id: "checkout", label: "会計", icon: <><path d="M4 20V10M10 20V4M16 20v-7M22 20V7" /></> },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-3 text-sm transition lg:px-4 ${
                currentPage === item.id
                  ? "bg-slate-100 font-semibold text-slate-900"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {item.icon}
              </svg>
              <span className="hidden lg:inline">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <div className="relative" ref={shopMenuRef}>
            <button
              type="button"
              onClick={() => {
                setIsShopMenuOpen((prev) => !prev);
                setIsMenuOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm text-slate-600 transition hover:bg-slate-50"
              aria-expanded={isShopMenuOpen}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" />
                </svg>
              </span>
              <span className="hidden sm:inline">{shopName || "○○美容室"}</span>
              <span className="text-slate-400">⌄</span>
            </button>
            {isShopMenuOpen && (
              <div className="absolute right-0 top-14 z-[60] w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                <button
                  type="button"
                  onClick={() => { onNavigate("profile"); setIsShopMenuOpen(false); }}
                  className="w-full rounded-lg px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50"
                >
                  店舗情報
                </button>
                <button
                  type="button"
                  onClick={() => { handleLogout(); }}
                  className="w-full rounded-lg px-4 py-3 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  ログアウト
                </button>
              </div>
            )}
          </div>

          <div className="relative" ref={settingsMenuRef}>
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen((prev) => !prev);
                setIsShopMenuOpen(false);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
              aria-label="店舗・アプリ設定"
              aria-expanded={isMenuOpen}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1.08 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.2.6.78 1 1.41 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
              </svg>
            </button>
            {isMenuOpen && (
              <div className="absolute right-0 top-14 z-[60] w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                <p className="px-3 pb-2 text-xs font-semibold text-slate-400">店舗・アプリ設定</p>
                <button
                  type="button"
                  onClick={() => { onNavigate("profile"); setIsMenuOpen(false); }}
                  className="w-full rounded-lg px-3 py-3 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                >
                  店舗情報
                </button>

                <div className="my-2 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    handleLogout();
                  }}
                  className="w-full rounded-lg px-3 py-3 text-left text-sm text-red-600 transition hover:bg-red-50"
                >
                  ログアウト
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
