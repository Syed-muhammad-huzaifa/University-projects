"use client";

import React from "react";
import { GitBranch } from "lucide-react";
import type { SearchResult } from "@/lib/api";
import { pkr } from "@/lib/money";

const ALGO_INFO: Record<string, { name: string; tagline: string; explain: string }> = {
  "A*": {
    name: "A*",
    tagline: "smartest — recommended",
    explain: "Guesses how far the finish is, so it finds the cheapest route while checking the fewest machines.",
  },
  UCS: {
    name: "UCS",
    tagline: "cheapest, but checks more",
    explain: "Always expands the cheapest next step. Same best route as A*, but it looks at more machines to get there.",
  },
  BFS: {
    name: "BFS",
    tagline: "fewest stops",
    explain: "Looks level by level and picks the route with the fewest steps. It ignores cost, so it can be expensive.",
  },
  DFS: {
    name: "DFS",
    tagline: "first route it finds",
    explain: "Dives down one path to the end and takes it. Fast to run, but the route is often not the best.",
  },
};

interface AlgoPickerProps {
  results: SearchResult[];
  selected: string;
  onSelect: (algo: string) => void;
}

/** Dropdown to choose which algorithm's route is drawn on the factory map. */
export function AlgoPicker({ results, selected, onSelect }: AlgoPickerProps) {
  if (!results.length) return null;

  const ORDER = ["A*", "UCS", "BFS", "DFS"];
  const sorted = [...results].sort(
    (a, b) => (ORDER.indexOf(a.algorithm) + 1 || 99) - (ORDER.indexOf(b.algorithm) + 1 || 99)
  );
  const astar = results.find((r) => r.algorithm === "A*") ?? null;
  const current = results.find((r) => r.algorithm === selected) ?? astar ?? results[0];
  const info = ALGO_INFO[current.algorithm];
  const costGap = astar && current.found ? current.total_cost_usd - astar.total_cost_usd : 0;
  const timeGap = astar && current.found ? current.total_time_hrs - astar.total_time_hrs : 0;
  const isBest = current.algorithm === "A*" || (current.found && Math.abs(costGap) < 0.5);

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-3.5 shadow-sm sm:p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[#C2410C]">
          <GitBranch className="h-4 w-4" />
        </span>
        <label className="flex min-w-0 flex-1 flex-col text-xs font-semibold text-slate-600 sm:flex-row sm:items-center sm:gap-3">
          <span className="shrink-0">Show the route found by:</span>
          <select
            value={current.algorithm}
            onChange={(e) => onSelect(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm font-semibold text-slate-900 focus:border-[#C2410C] focus:outline-none sm:mt-0 sm:max-w-xs"
          >
            {sorted.map((r) => (
              <option key={r.algorithm} value={r.algorithm}>
                {r.algorithm} — {ALGO_INFO[r.algorithm]?.tagline ?? "search method"}
              </option>
            ))}
          </select>
        </label>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
            !current.found
              ? "bg-rose-100 text-rose-800"
              : isBest
              ? "bg-emerald-100 text-emerald-800"
              : "bg-amber-100 text-amber-800"
          }`}
        >
          {!current.found ? "No route found" : isBest ? "Best route" : "Not the best route"}
        </span>
      </div>

      {info && <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{info.explain}</p>}

      {current.found && (
        <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          {[
            { k: "Time", v: `${current.total_time_hrs.toFixed(1)} h`, sub: current.algorithm !== "A*" && Math.abs(timeGap) >= 0.05 ? `${timeGap > 0 ? "+" : "−"}${Math.abs(timeGap).toFixed(1)} h vs A*` : "" },
            { k: "Cost", v: pkr(current.total_cost_usd), sub: current.algorithm !== "A*" && Math.abs(costGap) >= 0.5 ? `${pkr(costGap, { signed: true })} vs A*` : "" },
            { k: "Machines checked", v: String(current.nodes_expanded), sub: "fewer = smarter" },
            { k: "Thinking time", v: current.execution_time_ms < 1 ? "< 1 ms" : `${current.execution_time_ms.toFixed(1)} ms`, sub: "" },
          ].map((s) => (
            <div key={s.k} className="rounded-lg border border-stone-200 bg-[#FAF9F7] px-3 py-2">
              <dt className="text-slate-500">{s.k}</dt>
              <dd className="font-mono text-base font-bold text-slate-900">{s.v}</dd>
              {s.sub && (
                <div className={`text-[11px] ${s.sub.includes("+") ? "text-rose-700" : s.sub.includes("−") ? "text-emerald-700" : "text-slate-500"}`}>
                  {s.sub}
                </div>
              )}
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
