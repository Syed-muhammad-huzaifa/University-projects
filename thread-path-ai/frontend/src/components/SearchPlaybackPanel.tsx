"use client";

import React, { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, StepForward } from "lucide-react";
import type { Machine, SearchResult, Transfer } from "@/lib/api";

interface SearchPlaybackPanelProps {
  machines: Machine[];
  transfers: Transfer[];
  results: SearchResult[];
}

export function SearchPlaybackPanel({
  machines,
  transfers,
  results,
}: SearchPlaybackPanelProps) {
  const [selectedAlgo, setSelectedAlgo] = useState<string>("A*");
  const [step, setStep] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);

  const activeResult =
    results.find((r) => r.algorithm === selectedAlgo) || results[0] || null;
  const maxSteps = activeResult ? activeResult.expansion_order.length : 0;

  useEffect(() => {
    setStep(maxSteps);
    setPlaying(false);
  }, [selectedAlgo, maxSteps]);

  useEffect(() => {
    if (!playing || !activeResult) return;
    if (step >= maxSteps) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStep((s) => s + 1), 420);
    return () => clearTimeout(timer);
  }, [playing, step, maxSteps, activeResult]);

  if (!results.length) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
        Run a production order in the Control Room first to animate search node expansion.
      </div>
    );
  }

  const byId = new Map(machines.map((m) => [m.id, m]));
  const expandedSoFar = activeResult
    ? activeResult.expansion_order.slice(0, step)
    : [];
  const expandedSet = new Set(expandedSoFar);
  const currentHead = expandedSoFar[expandedSoFar.length - 1] || null;
  const finalPathSet = new Set(step >= maxSteps && activeResult ? activeResult.path : []);
  const astarRes = results.find((r) => r.algorithm === "A*");
  const heuristicEntries = astarRes
    ? Object.entries(astarRes.heuristic_snapshot).sort((a, b) => b[1] - a[1])
    : [];

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="min-w-0 rounded-xl border border-stone-200 bg-white p-4 shadow-sm lg:col-span-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Watch the search think, step by step
            </h3>
            <p className="text-xs text-slate-500">
              Watch how each algorithm explores the textile factory graph step by step.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {results.map((r) => (
              <button
                key={r.algorithm}
                type="button"
                onClick={() => setSelectedAlgo(r.algorithm)}
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition ${
                  selectedAlgo === r.algorithm
                    ? "bg-[#C2410C] text-white"
                    : "border border-stone-200 bg-[#FAF9F7] text-slate-700 hover:border-stone-300"
                }`}
              >
                {r.algorithm} ({r.nodes_expanded})
              </button>
            ))}
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-[#FAF9F7] px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (step >= maxSteps) setStep(0);
                setPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? "Pause" : "Animate"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStep((s) => Math.min(maxSteps, s + 1));
              }}
              className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-stone-100"
            >
              <StepForward className="h-3.5 w-3.5" />
              Step
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStep(0);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-stone-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
          <div className="font-mono text-slate-700">
            Step {step} / {maxSteps}{" "}
            {currentHead ? `· Pop: ${currentHead}` : ""}
          </div>
        </div>

        {/* Mobile Step Trace Playback Cards */}
        <div className="mb-3 rounded-xl border border-stone-200 bg-[#FAF9F7] p-3 sm:hidden">
          <div className="mb-2 text-[11px] font-semibold text-slate-600">
            Visited Order ({selectedAlgo})
          </div>
          <div className="flex flex-wrap gap-1.5 font-mono text-xs">
            {expandedSoFar.length === 0 ? (
              <span className="text-slate-400">Tap Animate or Step to watch node search.</span>
            ) : (
              expandedSoFar.map((nodeId, idx) => {
                const isHead = nodeId === currentHead;
                const isFinal = finalPathSet.has(nodeId);
                return (
                  <span
                    key={`mob-play-${idx}-${nodeId}`}
                    className={`rounded-md px-2 py-1 text-[11px] font-bold ${
                      isHead
                        ? "bg-[#C2410C] text-white"
                        : isFinal
                        ? "border border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border border-blue-200 bg-blue-50 text-blue-800"
                    }`}
                  >
                    {idx + 1}. {nodeId}
                  </span>
                );
              })
            )}
          </div>
        </div>

        <div className="hidden overflow-x-auto sm:block">
          <svg
            viewBox="0 0 1020 430"
            className="h-auto w-full rounded-xl border border-stone-200 bg-[#FAF9F7]"
          >
          {transfers.map((e) => {
            const from = byId.get(e.from_id);
            const to = byId.get(e.to_id);
            if (!from || !to) return null;
            const onFinal =
              finalPathSet.has(e.from_id) &&
              finalPathSet.has(e.to_id) &&
              activeResult &&
              activeResult.path.indexOf(e.to_id) ===
                activeResult.path.indexOf(e.from_id) + 1;
            return (
              <line
                key={`${e.from_id}-${e.to_id}`}
                x1={from.pos_x}
                y1={from.pos_y}
                x2={to.pos_x}
                y2={to.pos_y}
                stroke={onFinal ? "#059669" : "#cbd5e1"}
                strokeWidth={onFinal ? 3.5 : 1.2}
                className={onFinal ? "animate-thread-flow" : undefined}
              />
            );
          })}
          {machines.map((m) => {
            const isCurrent = currentHead === m.id;
            const isExpanded = expandedSet.has(m.id);
            const isDown = m.status !== "operational";
            let fill = "#ffffff";
            let stroke = "#cbd5e1";
            let textColor = "#475569";
            if (isDown) {
              fill = "#fef2f2";
              stroke = "#dc2626";
              textColor = "#991b1b";
            } else if (isCurrent) {
              fill = "#c2410c";
              stroke = "#9a3412";
              textColor = "#ffffff";
            } else if (finalPathSet.has(m.id)) {
              fill = "#ecfdf5";
              stroke = "#059669";
              textColor = "#065f46";
            } else if (isExpanded) {
              fill = "#eff6ff";
              stroke = "#2563eb";
              textColor = "#1e40af";
            }
            return (
              <g key={m.id}>
                <circle
                  cx={m.pos_x}
                  cy={m.pos_y}
                  r={22}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isCurrent ? 3 : 2}
                />
                <text
                  x={m.pos_x}
                  y={m.pos_y + 4}
                  textAnchor="middle"
                  fill={textColor}
                  className="font-mono text-xs font-bold"
                >
                  {m.id}
                </text>
              </g>
            );
          })}
          </svg>
        </div>
      </div>

      <div className="min-w-0 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-900">
          How A* estimates the remaining work, h(n)
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Stage-level minimum remaining cost from each node to END (guarantees h(n) &le; h*(n)).
        </p>
        <div className="mt-3 max-h-80 space-y-1.5 overflow-y-auto pr-1 text-xs">
          {heuristicEntries.map(([nodeId, hVal]) => (
            <div
              key={nodeId}
              className="flex items-center justify-between rounded-lg border border-stone-200 bg-[#FAF9F7] px-3 py-1.5"
            >
              <span className="font-mono font-bold text-[#C2410C]">{nodeId}</span>
              <span className="font-mono tabular-nums text-slate-700">
                h = {hVal.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
