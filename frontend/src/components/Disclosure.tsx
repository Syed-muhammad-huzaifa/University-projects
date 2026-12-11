import React from "react";
import { ChevronDown } from "lucide-react";

/** Numbered step heading: tells a first-time user what to do and why. */
export function StepHeading({
  step,
  title,
  hint,
}: {
  step?: number;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex items-start gap-3">
      {step !== undefined && (
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C2410C] font-mono text-xs font-bold text-white">
          {step}
        </span>
      )}
      <div>
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">{title}</h2>
        {hint && <p className="mt-0.5 text-sm text-slate-500">{hint}</p>}
      </div>
    </div>
  );
}

/** Collapsed-by-default section for advanced tools, so the page stays calm. */
export function Disclosure({
  title,
  hint,
  icon,
  children,
  defaultOpen = false,
}: {
  title: string;
  hint?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      className="group rounded-xl border border-stone-200 bg-white shadow-sm [&_summary::-webkit-details-marker]:hidden"
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl px-4 py-3.5 transition hover:bg-stone-50">
        {icon && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[#C2410C]">
            {icon}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-900">{title}</span>
          {hint && <span className="block text-xs text-slate-500">{hint}</span>}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-300 group-open:rotate-180" />
      </summary>
      <div className="space-y-4 border-t border-stone-200 p-3 sm:p-4">{children}</div>
    </details>
  );
}
