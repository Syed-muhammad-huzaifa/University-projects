import type { ReactNode } from "react";

interface Props {
  label: string;
  value: string | number;
  hint?: string;
  highlight?: "default" | "forest" | "amber" | "emerald";
  icon?: ReactNode;
}

export function MetricCard({
  label,
  value,
  hint,
  highlight = "default",
  icon,
}: Props) {
  const isForest = highlight === "forest";
  const valueColor =
    highlight === "forest"
      ? "text-white"
      : highlight === "amber"
        ? "text-amber-600"
        : highlight === "emerald"
          ? "text-emerald-700"
          : "text-slate-900";

  return (
    <div
      className={`rounded-[24px] p-5 shadow-sm transition hover:shadow-md ${
        isForest
          ? "bg-[#07261d] text-white"
          : "bg-white text-slate-900"
      }`}
    >
      <div
        className={`flex items-center gap-1.5 text-xs font-semibold ${
          isForest ? "text-emerald-300" : "text-slate-500"
        }`}
      >
        {icon}
        <span>{label}</span>
      </div>
      <div className={`mt-1.5 text-2xl font-extrabold tabular-nums ${valueColor}`}>
        {value}
      </div>
      {hint && (
        <div
          className={`mt-1 text-xs ${
            isForest ? "text-emerald-100/75" : "text-slate-500"
          }`}
        >
          {hint}
        </div>
      )}
    </div>
  );
}
