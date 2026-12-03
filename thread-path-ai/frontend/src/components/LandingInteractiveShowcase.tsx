"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, Cpu, ShieldAlert, XCircle } from "lucide-react";

type AlgoTab = "A*" | "UCS" | "BFS" | "DFS";

const ALGO_DETAILS: Record<
  AlgoTab,
  {
    name: string;
    badge: string;
    path: string[];
    time: string;
    cost: string;
    nodes: number;
    runtime: string;
    summary: string;
    barPct: number;
  }
> = {
  "A*": {
    name: "A* Search (Admissible Stage Heuristic)",
    badge: "Production Default",
    path: ["START", "S1", "W2", "D2", "F1", "P1", "END"],
    time: "38.40 hrs",
    cost: "$1,298.00",
    nodes: 12,
    runtime: "0.14 ms",
    summary:
      "Combines cumulative path cost g(n) with an admissible stage lower-bound heuristic h(n). Guarantees optimal cost while pruning 14% more expansions than UCS.",
    barPct: 75,
  },
  UCS: {
    name: "Uniform Cost Search (Dijkstra Variant)",
    badge: "Uninformed Optimal",
    path: ["START", "S1", "W2", "D2", "F1", "P1", "END"],
    time: "38.40 hrs",
    cost: "$1,298.00",
    nodes: 14,
    runtime: "0.11 ms",
    summary:
      "Expands strictly by lowest cumulative cost without heuristic guidance. Serves as our ground-truth optimality benchmark.",
    barPct: 88,
  },
  BFS: {
    name: "Breadth-First Search (Minimum Hops)",
    badge: "Fewest Transfers",
    path: ["START", "S1", "W4", "DF1", "P1", "END"],
    time: "35.35 hrs",
    cost: "$1,850.00",
    nodes: 16,
    runtime: "0.13 ms",
    summary:
      "Minimizes stage handoffs by routing through Integrated Dye-Finish (DF1), trading $552 extra operating cost for one fewer material transfer.",
    barPct: 100,
  },
  DFS: {
    name: "Depth-First Search (Feasibility Enumerator)",
    badge: "Path Discovery",
    path: ["START", "S1", "W1", "D1", "F1", "P1", "END"],
    time: "41.50 hrs",
    cost: "$1,425.00",
    nodes: 7,
    runtime: "0.28 ms",
    summary:
      "Rapidly verifies line reachability and enumerates all feasible alternative routes across spinning, weaving, dyeing, and finishing.",
    barPct: 44,
  },
};

export function LandingInteractiveShowcase() {
  const [compareMode, setCompareMode] = useState<"after" | "before">("after");
  const [activeAlgo, setActiveAlgo] = useState<AlgoTab>("A*");

  const algo = ALGO_DETAILS[activeAlgo];

  return (
    <div className="space-y-8">
      {/* Before vs After Interactive Comparison */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C2410C]">
              Operational Impact
            </div>
            <h3 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Static Spreadsheet Planning vs. ThreadPath AI
            </h3>
          </div>
          <div className="inline-flex rounded-xl border border-stone-200 bg-[#FAF9F7] p-1">
            <button
              type="button"
              onClick={() => setCompareMode("before")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                compareMode === "before"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Manual Spreadsheets
            </button>
            <button
              type="button"
              onClick={() => setCompareMode("after")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                compareMode === "after"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              ThreadPath AI Engine
            </button>
          </div>
        </div>

        {compareMode === "before" ? (
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                <XCircle className="h-4 w-4" />
                4.5 hrs Line Halt
              </div>
              <p className="mt-2 text-xs leading-relaxed text-rose-900/80">
                Supervisors manually inspect floor queues and phone shift leads when Loom W2 stalls.
              </p>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4">
              <div className="font-mono text-lg font-bold text-rose-700">+$675 SLA</div>
              <div className="mt-1 text-xs font-semibold text-rose-900">Late-Shipment Penalty</div>
              <p className="mt-1.5 text-xs text-rose-900/75">
                Unplanned stoppage misses the 42h export cutoff, triggering air-freight penalties.
              </p>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4">
              <div className="font-mono text-lg font-bold text-rose-700">Full Re-Spin</div>
              <div className="mt-1 text-xs font-semibold text-rose-900">Wasted Upstream WIP</div>
              <p className="mt-1.5 text-xs text-rose-900/75">
                Static plans fail to preserve completed spinning progress when downstream machines fail.
              </p>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4">
              <div className="font-mono text-lg font-bold text-rose-700">Blind Cost</div>
              <div className="mt-1 text-xs font-semibold text-rose-900">Zero Tariff Visibility</div>
              <p className="mt-1.5 text-xs text-rose-900/75">
                Reroutes ignore batch setup overages, fiber constraints, and peak electricity tariffs.
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                0.15 ms Reroute
              </div>
              <p className="mt-2 text-xs leading-relaxed text-emerald-950/80">
                Recovery Agent isolates W2 in Neon DB and reruns A* over healthy compatible looms instantly.
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="font-mono text-lg font-bold text-emerald-800">$0 Penalty</div>
              <div className="mt-1 text-xs font-semibold text-emerald-950">40.15h Beats 42h Cutoff</div>
              <p className="mt-1.5 text-xs text-emerald-950/75">
                Automated diversion through W4 keeps the Sapphire Export Cotton batch on schedule.
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="font-mono text-lg font-bold text-emerald-800">START → S1 Kept</div>
              <div className="mt-1 text-xs font-semibold text-emerald-950">Mid-Order Prefix</div>
              <p className="mt-1.5 text-xs text-emerald-950/75">
                Already-spun yarn on Frame S1 is preserved and routed directly into Weaving Loom W4.
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="font-mono text-lg font-bold text-[#C2410C]">92.0% OEE</div>
              <div className="mt-1 text-xs font-semibold text-slate-900">Full Cost Telemetry</div>
              <p className="mt-1.5 text-xs text-slate-600">
                Tracks kWh draw, batch vessel limits, and peak energy tariffs before committing the shift.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Search Algorithm Explorer */}
      <div className="grid gap-6 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm lg:grid-cols-12 sm:p-8">
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#C2410C]">
            <Cpu className="h-4 w-4" />
            Interactive Algorithm Explorer
          </div>
          <h3 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Four Classical Search Engines Compared
          </h3>
          <p className="text-xs leading-relaxed text-slate-600">
            Select any algorithm to inspect how it traverses the 16-node factory graph for a 5,000m
            Export Cotton batch.
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {(Object.keys(ALGO_DETAILS) as AlgoTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveAlgo(tab)}
                className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                  activeAlgo === tab
                    ? "border-[#C2410C] bg-[#C2410C] text-white shadow-sm"
                    : "border-stone-200 bg-[#FAF9F7] text-slate-800 hover:border-stone-300"
                }`}
              >
                <div className="font-mono text-sm font-bold">{tab}</div>
                <div
                  className={`text-[10px] ${
                    activeAlgo === tab ? "text-orange-100" : "text-slate-500"
                  }`}
                >
                  {ALGO_DETAILS[tab].nodes} nodes · {ALGO_DETAILS[tab].cost}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-stone-200 bg-[#FAF9F7] p-4 sm:p-5 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-base font-bold text-slate-900">{algo.name}</h4>
              <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#9A3412]">
                {algo.badge}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">{algo.summary}</p>

            {/* Selected Route Pills */}
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              {algo.path.map((node, idx) => (
                <React.Fragment key={`${activeAlgo}-${node}`}>
                  <span
                    className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${
                      node === "START" || node === "END"
                        ? "bg-slate-900 text-white"
                        : activeAlgo === "A*"
                        ? "border border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border border-stone-300 bg-white text-slate-800"
                    }`}
                  >
                    {node}
                  </span>
                  {idx < algo.path.length - 1 && (
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-stone-200 pt-4">
            <div className="grid grid-cols-2 gap-2 text-center font-mono sm:grid-cols-4">
              <div className="rounded-lg border border-stone-200 bg-white p-2">
                <div className="text-xs font-bold text-slate-900">{algo.time}</div>
                <div className="text-[10px] text-slate-500">Time</div>
              </div>
              <div className="rounded-lg border border-stone-200 bg-white p-2">
                <div className="text-xs font-bold text-[#C2410C]">{algo.cost}</div>
                <div className="text-[10px] text-slate-500">Cost</div>
              </div>
              <div className="rounded-lg border border-stone-200 bg-white p-2">
                <div className="text-xs font-bold text-slate-900">{algo.nodes}</div>
                <div className="text-[10px] text-slate-500">Expansions</div>
              </div>
              <div className="rounded-lg border border-stone-200 bg-white p-2">
                <div className="text-xs font-bold text-emerald-700">{algo.runtime}</div>
                <div className="text-[10px] text-slate-500">Runtime</div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <ShieldAlert className="h-3.5 w-3.5 text-[#C2410C]" />
              <span>
                Relative search effort:{" "}
                <strong className="font-mono text-slate-800">{algo.barPct}%</strong> of BFS
                footprint
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
