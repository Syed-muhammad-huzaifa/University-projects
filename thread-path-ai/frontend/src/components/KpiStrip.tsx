"use client";

import React from "react";
import { Clock, Cpu, DollarSign, ShieldCheck, Zap } from "lucide-react";
import type { RouteRecoverResponse, SearchResult } from "@/lib/api";

interface KpiStripProps {
  results: SearchResult[];
  recovery: RouteRecoverResponse | null;
  deadlineHours: number;
  activePath: string[];
  plantOeePct?: number;
}

export function KpiStrip({
  results,
  recovery,
  deadlineHours,
  activePath,
  plantOeePct = 92.0,
}: KpiStripProps) {
  const astar = results.find((r) => r.algorithm === "A*");
  const ucs = results.find((r) => r.algorithm === "UCS");

  const activeResult = recovery ? recovery.recovered_result : astar;
  const timeHrs = activeResult?.found ? activeResult.total_time_hrs : null;
  const costUsd = activeResult?.found ? activeResult.total_cost_usd : null;
  const energyKwh = activeResult?.found ? activeResult.total_energy_kwh : null;
  const batchSetups = activeResult?.found ? activeResult.batch_setups : 0;
  const margin = timeHrs !== null ? deadlineHours - timeHrs : null;
  const oee = recovery ? recovery.plant_oee_pct : plantOeePct;

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <div className="rounded-xl border border-stone-200 border-t-2 border-t-emerald-600 bg-white p-4 shadow-sm transition hover:shadow-md">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Delivery Time</span>
          <Clock className="h-4 w-4 text-emerald-600" />
        </div>
        <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
          {timeHrs !== null ? `${timeHrs.toFixed(2)}h` : "—"}
        </div>
        <div className="mt-1 text-xs">
          {margin !== null ? (
            <span className={margin >= 0 ? "font-medium text-emerald-700" : "font-medium text-rose-600"}>
              {margin >= 0
                ? `${margin.toFixed(1)}h early (${deadlineHours}h ship cutoff)`
                : `${Math.abs(margin).toFixed(1)}h late (>${deadlineHours}h cutoff)`}
            </span>
          ) : (
            <span className="text-slate-400">Select an order or run planner</span>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 border-t-2 border-t-[#C2410C] bg-white p-4 shadow-sm transition hover:shadow-md">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Production Cost</span>
          <DollarSign className="h-4 w-4 text-[#C2410C]" />
        </div>
        <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
          {costUsd !== null ? `$${costUsd.toFixed(2)}` : "—"}
        </div>
        <div className="mt-1 truncate font-mono text-[11px] text-slate-500">
          {activePath.length ? activePath.join(" → ") : "No active line route"}
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 border-t-2 border-t-amber-500 bg-white p-4 shadow-sm transition hover:shadow-md">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Power &amp; Dye Batching</span>
          <Zap className="h-4 w-4 text-amber-600" />
        </div>
        <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
          {energyKwh !== null ? `${energyKwh.toFixed(0)} kWh` : "—"}
        </div>
        <div className="mt-1 text-xs text-slate-500">
          {batchSetups > 0
            ? `${batchSetups} extra dye/loom changeover(s)`
            : "Single dye-lot batching OK"}
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 border-t-2 border-t-blue-600 bg-white p-4 shadow-sm transition hover:shadow-md">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Mill Efficiency (OEE)</span>
          <Cpu className="h-4 w-4 text-blue-600" />
        </div>
        <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
          {oee.toFixed(1)}%
        </div>
        <div className="mt-1 text-xs text-slate-500">
          {astar?.found && ucs?.found
            ? `Smart search checked ${astar.nodes_expanded} vs ${ucs.nodes_expanded} steps`
            : "Live plant availability & speed"}
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 border-t-2 border-t-rose-600 bg-white p-4 shadow-sm transition hover:shadow-md">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Delay Protection</span>
          <ShieldCheck className="h-4 w-4 text-rose-600" />
        </div>
        <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
          {recovery ? `$${recovery.sla_penalty_avoided_usd.toFixed(0)} saved` : "Protected"}
        </div>
        <div className="mt-1 text-xs text-slate-500">
          {recovery
            ? `~${recovery.manual_delay_avoided_hrs.toFixed(1)}h downtime avoided`
            : "Tap any machine to test fault"}
        </div>
      </div>
    </section>
  );
}
