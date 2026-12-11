"use client";

import React from "react";
import { pkr } from "@/lib/money";
import { AlertOctagon, CheckCircle2, Clock, DollarSign, FlaskConical, RotateCcw, ShieldAlert, Wrench } from "lucide-react";
import type { Machine, RouteRecoverResponse, SearchResult } from "@/lib/api";

interface StatusBannerProps {
  results: SearchResult[];
  algorithm?: string;
  recovery: RouteRecoverResponse | null;
  deadlineHours: number;
  machines: Machine[];
  busy: boolean;
  onTestBreakdown: () => void;
  onRestoreMachine: (machineId: string) => void;
}

type Tone = "ok" | "rerouted" | "danger";

const TONES: Record<Tone, { ring: string; chip: string; icon: React.ReactNode; label: string }> = {
  ok: {
    ring: "border-emerald-200 bg-gradient-to-br from-emerald-50 to-white",
    chip: "bg-emerald-600 text-white",
    icon: <CheckCircle2 className="h-5 w-5" />,
    label: "All good",
  },
  rerouted: {
    ring: "border-orange-300 bg-gradient-to-br from-orange-50 to-white",
    chip: "bg-[#C2410C] text-white",
    icon: <ShieldAlert className="h-5 w-5" />,
    label: "Fixed automatically",
  },
  danger: {
    ring: "border-rose-300 bg-gradient-to-br from-rose-50 to-white",
    chip: "bg-rose-600 text-white",
    icon: <AlertOctagon className="h-5 w-5" />,
    label: "Needs attention",
  },
};

/** One plain-language answer to "is my order going to be on time?" */
export function StatusBanner({
  algorithm = "A*",
  results,
  recovery,
  deadlineHours,
  machines,
  busy,
  onTestBreakdown,
  onRestoreMachine,
}: StatusBannerProps) {
  const physical = machines.filter((m) => !m.stage.startsWith("virtual"));
  const down = physical.filter((m) => m.status !== "operational");
  const working = physical.length - down.length;

  const best =
    recovery?.recovered_result ??
    results.find((r) => r.algorithm === algorithm) ??
    results.find((r) => r.algorithm === "A*") ??
    null;
  const showingOther = !recovery && algorithm !== "A*" && best?.algorithm === algorithm;
  const found = best?.found ?? false;
  const hours = best?.total_time_hrs ?? null;
  const cost = best?.total_cost_usd ?? null;
  const slack = hours !== null ? deadlineHours - hours : null;
  const onTime = slack !== null && slack >= 0;

  let tone: Tone = "ok";
  let headline = "Everything is running normally.";
  let detail = "Your order follows the cheapest safe route through the mill.";

  if (best && !found) {
    tone = "danger";
    headline = "No route is possible right now.";
    detail =
      down.length > 0
        ? `Machine${down.length > 1 ? "s" : ""} ${down.map((m) => m.id).join(", ")} ${
            down.length > 1 ? "are" : "is"
          } down and nothing else can do that step. Restore it to continue.`
        : "No machine combination can process this fabric. Try a different fabric.";
  } else if (down.length > 0 || recovery) {
    tone = onTime ? "rerouted" : "danger";
    const names = down.length
      ? down.map((m) => m.id).join(", ")
      : recovery?.failed_machine_id ?? "A machine";
    headline = `${names} ${down.length > 1 ? "are" : "is"} down — your order was rerouted.`;
    detail = onTime
      ? "Work already finished was kept, and the rest moved to healthy machines. The deadline is still safe."
      : "A backup route was found, but it will miss the deadline. Consider restoring the machine or a faster priority.";
  }

  if (showingOther && tone === "ok") {
    detail = `Numbers below are for the route found by ${algorithm}. Switch back to A* for the best route.`;
  }

  const stats = [
    {
      icon: <Clock className="h-4 w-4" />,
      label: "Ready in",
      value: hours !== null ? `${hours.toFixed(1)} h` : "—",
      sub:
        slack === null
          ? "Pick an order or plan a batch"
          : onTime
          ? `${slack.toFixed(1)} h before the ${deadlineHours}h deadline`
          : `${Math.abs(slack).toFixed(1)} h after the ${deadlineHours}h deadline`,
      subTone: slack === null ? "text-slate-500" : onTime ? "text-emerald-700" : "text-rose-700",
    },
    {
      icon: <DollarSign className="h-4 w-4" />,
      label: "Production cost",
      value: cost !== null ? pkr(cost) : "—",
      sub:
        recovery?.cost_delta_usd != null && recovery.cost_delta_usd !== 0
          ? `${pkr(recovery.cost_delta_usd, { signed: true })} because of the reroute`
          : showingOther
          ? `Route found by ${algorithm}`
          : "Cheapest safe route",
      subTone: "text-slate-500",
    },
    {
      icon: <Wrench className="h-4 w-4" />,
      label: "Machines working",
      value: `${working} of ${physical.length}`,
      sub: down.length ? `${down.length} down: ${down.map((m) => m.id).join(", ")}` : "No problems",
      subTone: down.length ? "text-rose-700" : "text-slate-500",
    },
  ];

  const t = TONES[tone];

  return (
    <section className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${t.ring}`} aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${t.chip}`}
          >
            {t.icon}
            {t.label}
          </span>
          <h2 className="mt-2.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{headline}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">{detail}</p>
        </div>

        <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
          {down.length > 0 ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onRestoreMachine(down[0].id)}
              className="inline-flex w-full items-center justify-center gap-1.5 sm:w-auto rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              Fix machine {down[0].id}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={onTestBreakdown}
              title="Pretend loom W2 just broke — watch the order reroute itself"
              className="inline-flex w-full items-center justify-center gap-1.5 sm:w-auto rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-[#C2410C] hover:text-[#9A3412] disabled:opacity-50"
            >
              <FlaskConical className="h-4 w-4 text-[#C2410C]" />
              Try a breakdown
            </button>
          )}
        </div>
      </div>

      <dl className="mt-4 grid gap-2.5 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-stone-200/80 bg-white/80 px-3.5 py-3">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <span className="text-[#C2410C]">{s.icon}</span>
              {s.label}
            </dt>
            <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">{s.value}</dd>
            <div className={`mt-0.5 text-[11px] ${s.subTone}`}>{s.sub}</div>
          </div>
        ))}
      </dl>
    </section>
  );
}

