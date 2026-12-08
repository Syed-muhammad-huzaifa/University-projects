"use client";

import React, { useState } from "react";
import type { SearchResult } from "@/lib/api";

interface AlgorithmComparisonTableProps {
  results: SearchResult[];
}

export function AlgorithmComparisonTable({ results }: AlgorithmComparisonTableProps) {
  const [showTrace, setShowTrace] = useState(true);

  if (!results.length) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-4 text-sm text-slate-500 shadow-sm">
        Select a scenario or run a production order to compare BFS, DFS, Uniform Cost Search, and A*.
      </div>
    );
  }

  const maxNodes = Math.max(...results.map((r) => r.nodes_expanded), 1);
  const maxCost = Math.max(...results.filter((r) => r.found).map((r) => r.total_cost_usd), 1);

  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900">
          Search Algorithm Comparison &amp; Expansion Trace
        </h2>
        <button
          type="button"
          onClick={() => setShowTrace((v) => !v)}
          className="rounded-lg border border-stone-300 bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-stone-100"
        >
          {showTrace ? "Hide Expansion Trace" : "Show Expansion Trace"}
        </button>
      </div>

      {/* Mobile Comparison Cards */}
      <div className="grid grid-cols-1 gap-2.5 md:hidden">
        {results.map((r) => {
          const isAStar = r.algorithm === "A*";
          return (
            <div
              key={`mob-${r.algorithm}`}
              className={`rounded-xl border p-3 ${
                isAStar ? "border-emerald-300 bg-emerald-50/60" : "border-stone-200 bg-[#FAF9F7]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-mono text-sm font-bold text-slate-900">
                  {r.algorithm}
                  {isAStar && (
                    <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      CHOSEN
                    </span>
                  )}
                </div>
                <div className="font-mono text-xs font-bold text-[#C2410C]">
                  {r.found ? `${r.total_time_hrs.toFixed(1)}h · $${r.total_cost_usd.toFixed(0)}` : "No route"}
                </div>
              </div>
              <div className="mt-1.5 font-mono text-[11px] text-slate-700">
                {r.found ? r.path.join(" → ") : "No feasible route"}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-2 text-[11px] text-slate-600">
                <span>{r.optimal_for}</span>
                <span className="font-mono font-semibold text-slate-800">
                  {r.nodes_expanded} steps · {r.execution_time_ms.toFixed(2)} ms
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-stone-200 bg-[#FAF9F7] text-slate-500">
              <th className="px-3 py-2.5 font-semibold">Algorithm</th>
              <th className="px-3 py-2.5 font-semibold">Selected Route</th>
              <th className="px-3 py-2.5 font-semibold">Time (hrs)</th>
              <th className="px-3 py-2.5 font-semibold">Cost ($)</th>
              <th className="px-3 py-2.5 font-semibold">Nodes</th>
              <th className="px-3 py-2.5 font-semibold">Runtime (ms)</th>
              <th className="px-3 py-2.5 font-semibold">Role / Optimality</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => {
              const isAStar = r.algorithm === "A*";
              return (
                <tr
                  key={r.algorithm}
                  className={`border-b border-stone-100 transition ${
                    isAStar ? "bg-emerald-50/60" : "hover:bg-stone-50"
                  }`}
                >
                  <td className="px-3 py-2.5 font-mono font-bold text-slate-900">
                    {r.algorithm}
                    {isAStar && (
                      <span className="ml-1.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        CHOSEN
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs text-slate-700">
                    {r.found ? r.path.join(" → ") : "No feasible route"}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-slate-800">
                    {r.found ? `${r.total_time_hrs.toFixed(2)}h` : "—"}
                  </td>
                  <td className="px-3 py-2.5 font-mono font-semibold tabular-nums text-[#C2410C]">
                    {r.found ? `$${r.total_cost_usd.toFixed(2)}` : "—"}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-slate-900">
                    {r.nodes_expanded}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-slate-600">
                    {r.execution_time_ms.toFixed(3)}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">
                    <span className="font-medium text-slate-800">{r.optimal_for}</span>
                    {r.all_paths_count ? ` (${r.all_paths_count} paths)` : ""}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 border-t border-stone-200 pt-3 md:grid-cols-2">
        <div>
          <div className="mb-2 text-xs font-semibold text-slate-700">
            Nodes Expanded (Lower = Faster Guided Search)
          </div>
          <div className="space-y-2">
            {results.map((r) => {
              const pct = Math.max(8, Math.round((r.nodes_expanded / maxNodes) * 100));
              return (
                <div key={`nodes-${r.algorithm}`} className="flex items-center gap-2 text-xs">
                  <span className="w-10 font-mono font-bold text-slate-800">{r.algorithm}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-stone-200">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        r.algorithm === "A*" ? "bg-emerald-600" : "bg-slate-600"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-mono tabular-nums text-slate-700">
                    {r.nodes_expanded}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-2 text-xs font-semibold text-slate-700">
            Total Route Cost Comparison (USD)
          </div>
          <div className="space-y-2">
            {results.map((r) => {
              const pct = r.found
                ? Math.max(8, Math.round((r.total_cost_usd / maxCost) * 100))
                : 0;
              return (
                <div key={`cost-${r.algorithm}`} className="flex items-center gap-2 text-xs">
                  <span className="w-10 font-mono font-bold text-slate-800">{r.algorithm}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-stone-200">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        r.algorithm === "A*" || r.algorithm === "UCS"
                          ? "bg-[#C2410C]"
                          : "bg-amber-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-16 text-right font-mono tabular-nums text-slate-700">
                    {r.found ? `$${r.total_cost_usd.toFixed(0)}` : "N/A"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {showTrace && (
        <div className="space-y-2 border-t border-stone-200 pt-3">
          <div className="text-xs font-semibold text-slate-700">
            Search Expansion Sequence (Order Nodes Were Popped / Visited)
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {results.map((r) => (
              <div
                key={`trace-${r.algorithm}`}
                className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-2.5"
              >
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-800">
                  <span className="font-mono">{r.algorithm} Trace</span>
                  <span className="font-mono text-slate-500">
                    {r.expansion_order.length} steps
                  </span>
                </div>
                <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                  {r.expansion_order.map((nodeId, idx) => (
                    <span
                      key={`${r.algorithm}-${idx}-${nodeId}`}
                      className={`rounded px-1.5 py-0.5 ${
                        r.path.includes(nodeId)
                          ? "bg-emerald-100 font-bold text-emerald-800"
                          : "border border-stone-200 bg-white text-slate-600"
                      }`}
                    >
                      {idx + 1}.{nodeId}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
