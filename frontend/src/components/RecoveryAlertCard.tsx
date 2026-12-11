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
  const delta = recovery.time_delta_hrs;
  const costDelta = recovery.cost_delta_usd;
  const finished = recovery.completed_prefix.filter((id) => id !== "START");

  return (
    <div className="rounded-xl border border-orange-300 bg-orange-50/70 p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-[#C2410C]" />
          <h3 className="text-sm font-bold text-slate-900 sm:text-base">
            Machine {recovery.failed_machine_id} broke — here&apos;s how your order was saved
          </h3>
        </div>
        <span className="rounded-full border border-orange-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-[#9A3412]">
          New route found in{" "}
          {recovered_result.execution_time_ms < 1
            ? "under 1 ms"
            : `${recovered_result.execution_time_ms.toFixed(1)} ms`}
        </span>
      </div>

      <p className="mt-2 text-sm text-slate-700">
        {finished.length > 0
          ? `Finished work (${finished.join(" → ")}) was kept — the order carries on from ${recovery.resumed_from_node} instead of starting over.`
          : "Every healthy machine was checked to find the fastest safe backup route."}
      </p>

      <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <div className="font-medium text-slate-500">Old route</div>
          <div className="mt-1 font-mono text-slate-700">{recovery.previous_path.join(" → ")}</div>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
          <div className="font-medium text-emerald-800">New route</div>
          <div className="mt-1 font-mono font-bold text-emerald-900">
            {recovered_result.found ? recovered_result.path.join(" → ") : "No safe alternative found"}
          </div>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <div className="font-medium text-slate-500">What it means</div>
          <div className="mt-1 font-semibold text-slate-900">
            {recovered_result.total_time_hrs.toFixed(1)} h · ${Math.round(recovered_result.total_cost_usd)}
          </div>
          <div className="text-[11px] text-slate-600">
            {delta !== null && costDelta !== null
              ? `${delta >= 0 ? "+" : "−"}${Math.abs(delta).toFixed(1)} h and ${costDelta >= 0 ? "+" : "−"}$${Math.abs(Math.round(costDelta))} vs before`
              : "Compared with the old route"}
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-emerald-700">
            Avoids about ${recovery.sla_penalty_avoided_usd.toFixed(0)} in late-delivery penalties
          </div>
        </div>
      </div>
    </div>
  );
}
