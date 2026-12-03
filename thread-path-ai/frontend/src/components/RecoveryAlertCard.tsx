"use client";

import React from "react";
import { ShieldAlert } from "lucide-react";
import type { RouteRecoverResponse } from "@/lib/api";

interface RecoveryAlertCardProps {
  recovery: RouteRecoverResponse | null;
}

export function RecoveryAlertCard({ recovery }: RecoveryAlertCardProps) {
  if (!recovery) return null;

  const { recovered_result } = recovery;

  return (
    <div className="rounded-xl border border-orange-300 bg-orange-50/70 p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-[#C2410C]" />
          <h3 className="text-sm font-bold text-slate-900">
            Instant Fault Recovery — Machine {recovery.failed_machine_id} Marked Offline
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {recovery.completed_prefix.length > 0 && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
              Saved Work: {recovery.completed_prefix.join(" → ")} (Resumed from {recovery.resumed_from_node})
            </span>
          )}
          <span className="rounded-full border border-orange-200 bg-white px-2.5 py-0.5 font-mono text-xs font-semibold text-[#9A3412]">
            Rerouted in {recovered_result.execution_time_ms.toFixed(3)} ms
          </span>
        </div>
      </div>

      <p className="mt-2 text-xs text-slate-700">
        {recovery.completed_prefix.length > 0
          ? `Already finished stages (${recovery.completed_prefix.join(" → ")}) were kept intact so the batch never restarts from scratch.`
          : "All remaining compatible machines were checked to pick the fastest safe backup route."}
      </p>

      <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <div className="text-slate-500">Previous Route</div>
          <div className="mt-1 font-mono font-medium text-slate-700">
            {recovery.previous_path.join(" → ")}
          </div>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
          <div className="text-emerald-800">Recovered A* Route</div>
          <div className="mt-1 font-mono font-bold text-emerald-900">
            {recovered_result.found
              ? recovered_result.path.join(" → ")
              : "No feasible alternative!"}
          </div>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <div className="text-slate-500">Impact &amp; SLA Savings</div>
          <div className="mt-1 font-mono font-semibold text-slate-900">
            {recovered_result.total_time_hrs.toFixed(2)}h | $
            {recovered_result.total_cost_usd.toFixed(2)}
            {recovery.time_delta_hrs !== null && (
              <span className="ml-1 text-[#C2410C]">
                ({recovery.time_delta_hrs >= 0 ? "+" : ""}
                {recovery.time_delta_hrs.toFixed(2)}h)
              </span>
            )}
          </div>
          <div className="text-[11px] font-medium text-emerald-700">
            ~{recovery.manual_delay_avoided_hrs.toFixed(1)}h wait · ${recovery.sla_penalty_avoided_usd.toFixed(0)} SLA saved
          </div>
        </div>
      </div>
    </div>
  );
}
