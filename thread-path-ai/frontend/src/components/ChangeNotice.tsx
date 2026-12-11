"use client";

import React from "react";
import { CheckCircle2, X } from "lucide-react";

export interface ChangeNoticeData {
  id: number;
  title: string;
  lines: string[];
  tone: "ok" | "warn";
  actionLabel?: string;
  onAction?: () => void;
}

/** Sticky "what just changed" card so every button press has a visible result. */
export function ChangeNotice({
  notice,
  onDismiss,
}: {
  notice: ChangeNoticeData | null;
  onDismiss: () => void;
}) {
  if (!notice) return null;
  const warn = notice.tone === "warn";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`sticky top-2 z-30 rounded-xl border p-3.5 shadow-lg backdrop-blur ${
        warn ? "border-orange-300 bg-orange-50/95" : "border-emerald-300 bg-emerald-50/95"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <CheckCircle2 className={`mt-0.5 h-5 w-5 shrink-0 ${warn ? "text-[#C2410C]" : "text-emerald-600"}`} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-slate-900">{notice.title}</div>
          <ul className="mt-1 space-y-0.5 text-[13px] leading-snug text-slate-700">
            {notice.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          {notice.actionLabel && notice.onAction && (
            <button
              type="button"
              onClick={notice.onAction}
              className="mt-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700"
            >
              {notice.actionLabel} →
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="rounded-md p-1 text-slate-500 transition hover:bg-black/5 hover:text-slate-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
