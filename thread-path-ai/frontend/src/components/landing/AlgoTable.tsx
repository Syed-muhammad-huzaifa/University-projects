"use client";

import React from "react";
import { useInView } from "@/components/landing/Reveal";

const ALGOS = [
  { name: "A*", cost: 1298, nodes: 12, runtime: "0.14 ms", note: "Optimal · guided", best: true },
  { name: "UCS", cost: 1298, nodes: 14, runtime: "0.11 ms", note: "Optimal · uninformed", best: false },
  { name: "BFS", cost: 1850, nodes: 16, runtime: "0.13 ms", note: "Fewest hand-offs", best: false },
  { name: "DFS", cost: 1425, nodes: 7, runtime: "0.28 ms", note: "Feasibility check", best: false },
];
const MAX_COST = 1850;

export function AlgoTable() {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);

  return (
    <div
      ref={ref}
      className={`overflow-hidden rounded-3xl border border-white/10 bg-[#0A0D13] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] ${
        inView ? "in-view" : ""
      }`}
    >
      <div className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-white/[0.07] px-5 py-3.5 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500 sm:grid-cols-[88px_1fr_70px_80px]">
        <span>Engine</span>
        <span className="hidden sm:block">Route cost</span>
        <span className="hidden text-right sm:block">Nodes</span>
        <span className="text-right">Runtime</span>
      </div>

      {ALGOS.map((a, i) => (
        <div
          key={a.name}
          className={`grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 border-b border-white/[0.05] px-5 py-5 transition-colors last:border-b-0 hover:bg-white/[0.03] sm:grid-cols-[88px_1fr_70px_80px] ${
            a.best ? "bg-orange-500/[0.07] hover:bg-orange-500/[0.1]" : ""
          }`}
        >
          <div>
            <div className="flex items-center gap-2">
              <span className={`font-mono text-lg font-bold ${a.best ? "text-orange-300" : "text-white"}`}>
                {a.name}
              </span>
              {a.best && (
                <span className="rounded-full bg-orange-500 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
                  Default
                </span>
              )}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">{a.note}</div>
          </div>

          <div className="order-last col-span-2 sm:order-none sm:col-span-1">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className={`bar-grow h-full rounded-full ${
                  a.best ? "bg-gradient-to-r from-orange-500 to-amber-300 shadow-[0_0_14px_rgba(251,146,60,0.7)]" : "bg-slate-500"
                }`}
                style={{ width: `${(a.cost / MAX_COST) * 100}%`, ["--d" as string]: `${i * 140}ms` }}
              />
            </div>
            <div className="mt-1.5 font-mono text-xs text-slate-300">${a.cost.toLocaleString("en-US")}</div>
          </div>

          <div className="hidden text-right font-mono text-sm tabular-nums text-slate-300 sm:block">{a.nodes}</div>
          <div className="text-right font-mono text-sm tabular-nums text-slate-300">{a.runtime}</div>
        </div>
      ))}
    </div>
  );
}
