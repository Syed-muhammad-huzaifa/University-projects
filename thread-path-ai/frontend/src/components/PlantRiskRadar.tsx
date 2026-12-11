"use client";

import React, { useState } from "react";
import { pkr } from "@/lib/money";
import { Activity, AlertTriangle, ArrowRight, ShieldAlert, ShieldCheck, Wrench } from "lucide-react";
import type { PlantDiagnosticsResponse } from "@/lib/api";

interface PlantRiskRadarProps {
  diagnostics: PlantDiagnosticsResponse | null;
  busy: boolean;
  onSimulatePreemptiveBypass: (machineId: string) => void;
}

export function PlantRiskRadar({
  diagnostics,
  busy,
  onSimulatePreemptiveBypass,
}: PlantRiskRadarProps) {
  const [showAll, setShowAll] = useState(false);
  if (!diagnostics) return null;

  const totalUnits = diagnostics.operational_count + diagnostics.down_count;
  const visibleAlerts = showAll ? diagnostics.alerts : diagnostics.alerts.slice(0, 3);
  const gaugeTone =
    diagnostics.risk_level === "critical"
      ? "bg-rose-500"
      : diagnostics.risk_level === "high"
      ? "bg-orange-500"
      : diagnostics.risk_level === "moderate"
      ? "bg-amber-400"
      : "bg-emerald-500";

  const badgeTone =
    diagnostics.risk_level === "critical"
      ? "border-rose-300 bg-rose-50 text-rose-800"
      : diagnostics.risk_level === "high"
      ? "border-orange-300 bg-orange-50 text-[#9A3412]"
      : diagnostics.risk_level === "moderate"
      ? "border-amber-300 bg-amber-50 text-amber-800"
      : "border-emerald-300 bg-emerald-50 text-emerald-800";

  return (
    <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#C2410C]" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              AI Predictive Risk &amp; Bottleneck Radar
            </h2>
            <p className="text-[11px] text-slate-500">
              Live scan for preventive maintenance due, queue spikes, and multi-order contention
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase ${badgeTone}`}>
            Risk {diagnostics.risk_score}/100 · {diagnostics.risk_level}
          </span>
          {diagnostics.preemptive_bypass_machine &&
            diagnostics.preemptive_bypass_path.length > 0 && (
              <button
                type="button"
                disabled={busy}
                title={`Marks ${diagnostics.preemptive_bypass_machine} DOWN in the live plant and re-routes with A*`}
                onClick={() =>
                  onSimulatePreemptiveBypass(diagnostics.preemptive_bypass_machine!)
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#080A0F] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
              >
                <ShieldAlert className="h-3.5 w-3.5 text-orange-400" />
                Simulate {diagnostics.preemptive_bypass_machine} bypass
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200"
          role="meter"
          aria-label="Plant risk score"
          aria-valuenow={diagnostics.risk_score}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={`h-full rounded-full transition-[width] duration-700 ${gaugeTone}`}
            style={{ width: `${Math.max(4, diagnostics.risk_score)}%` }}
          />
        </div>
        <span className="shrink-0 font-mono text-[10px] text-slate-500">
          {diagnostics.operational_count}/{totalUnits} units up · OEE {diagnostics.plant_oee_pct.toFixed(1)}%
        </span>
      </div>

      {diagnostics.alerts.length === 0 ? (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          All {totalUnits} physical machines are healthy with zero maintenance or congestion alerts.
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
          {visibleAlerts.map((alert, idx) => (
            <div
              key={`${alert.machine_id}-${alert.category}-${idx}`}
              className={`rounded-lg border p-3 text-xs ${
                alert.severity === "critical"
                  ? "border-rose-200 bg-rose-50/70"
                  : alert.severity === "warning"
                  ? "border-amber-200 bg-amber-50/60"
                  : "border-stone-200 bg-[#FAF9F7]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-slate-900">
                  {alert.category === "maintenance" ? (
                    <Wrench className="h-3.5 w-3.5 text-amber-600" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-[#C2410C]" />
                  )}
                  {alert.machine_id} · {alert.floor_zone}
                </span>
                <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-slate-600">
                  {alert.category}
                </span>
              </div>
              <div className="mt-1 font-semibold text-slate-900">{alert.title}</div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                {alert.recommendation}
              </p>
            </div>
          ))}
        </div>
      )}

      {diagnostics.alerts.length > 3 && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="mt-2.5 font-mono text-[11px] font-semibold text-[#C2410C] hover:underline"
        >
          {showAll ? "Show top 3 only" : `Show all ${diagnostics.alerts.length} alerts`}
        </button>
      )}

      {diagnostics.preemptive_bypass_machine && diagnostics.preemptive_bypass_path.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-[#FAF9F7] px-3 py-2 text-[11px]">
          <span className="text-slate-600">
            <strong className="font-mono text-[#C2410C]">AI PRE-EMPTIVE BACKUP:</strong>{" "}
            If {diagnostics.preemptive_bypass_machine} enters service, route via{" "}
            <span className="font-mono font-bold text-slate-900">
              {diagnostics.preemptive_bypass_path.join(" → ")}
            </span>
          </span>
          {diagnostics.preemptive_time_hrs !== null && diagnostics.preemptive_cost_usd !== null && (
            <span className="font-mono font-semibold text-emerald-700">
              {diagnostics.preemptive_time_hrs.toFixed(1)}h · {pkr(diagnostics.preemptive_cost_usd)}
            </span>
          )}
        </div>
      )}
    </section>
  );
}

