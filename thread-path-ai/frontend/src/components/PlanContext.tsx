"use client";

import React from "react";
import { ClipboardList } from "lucide-react";

/** One line that says which order/batch every number, route and AI answer on the page is about. */
export function PlanContext({
  label,
  detail,
  isOrder,
  onChange,
}: {
  label: string;
  detail: string;
  isOrder: boolean;
  onChange?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 shadow-sm">
      <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
        <ClipboardList className="h-3.5 w-3.5 text-[#C2410C]" />
        Working on
      </span>
      <span className="min-w-0 flex-1 text-sm font-semibold text-slate-900">
        {label}
        <span className="ml-2 font-normal text-slate-600">{detail}</span>
      </span>
      <span className="text-[11px] text-slate-500">
        The route, the AI report and the AI assistant all use this {isOrder ? "order" : "batch"}.
      </span>
      {onChange && (
        <button
          type="button"
          onClick={onChange}
          className="rounded-lg border border-stone-300 bg-[#FAF9F7] px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-[#C2410C] hover:text-[#9A3412]"
        >
          Change
        </button>
      )}
    </div>
  );
}
