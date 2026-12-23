"use client";

import { useId, useState } from "react";

// 長いメモで表示が崩れないよう、ボタンを押したときだけ内容を表示する
export default function MemoToggle({ memo }: { memo: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const contentId = useId();
  const text = memo.trim();

  if (!text) {
    return <p className="text-sm text-slate-400">メモなし</p>;
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-controls={contentId}
        className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 transition hover:bg-blue-100"
      >
        {isOpen ? "メモを閉じる ▲" : "メモを見る ▼"}
      </button>
      {isOpen && (
        <p
          id={contentId}
          className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700"
        >
          {text}
        </p>
      )}
    </div>
  );
}
