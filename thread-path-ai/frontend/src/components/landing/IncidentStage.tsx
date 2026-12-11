"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, RotateCcw, Zap } from "lucide-react";

type Orientation = "h" | "v";

interface GraphNode {
  id: string;
  stage: number; // column / row index, 0 = START, 6 = END
  slot: number; // position within the stage
  count: number; // nodes in this stage
}

const STAGES = [
  { label: "Intake", ids: ["START"] },
  { label: "Spinning", ids: ["S1", "S2"] },
  { label: "Weaving", ids: ["W1", "W2", "W3", "W4"] },
  { label: "Dyeing", ids: ["D1", "D2", "D3"] },
  { label: "Finishing", ids: ["F1", "F2"] },
  { label: "Packing", ids: ["P1", "P2"] },
  { label: "Dispatch", ids: ["END"] },
] as const;

const NODES: GraphNode[] = STAGES.flatMap((s, stage) =>
  s.ids.map((id, slot) => ({ id, stage, slot, count: s.ids.length }))
);

const EDGES: [string, string][] = STAGES.slice(0, -1).flatMap((s, i) =>
  s.ids.flatMap((a) => STAGES[i + 1].ids.map((b) => [a, b] as [string, string]))
);

const ROUTE_OK = ["START", "S1", "W2", "D2", "F1", "P1", "END"];
const ROUTE_FAULT = ["START", "S1", "W4", "D3", "F1", "P1", "END"];
const FAILED = "W2";

const LAYOUT = {
  h: { w: 1000, h: 380, nodeW: 54, nodeH: 32, padA: 62, gapA: 146, centerB: 200, gapB: 80, labelY: 22 },
  v: { w: 360, h: 580, nodeW: 50, nodeH: 30, padA: 44, gapA: 82, centerB: 196, gapB: 74, labelY: 0 },
} as const;

function place(node: GraphNode, o: Orientation) {
  const L = LAYOUT[o];
  const along = L.padA + node.stage * L.gapA;
  const across = L.centerB + (node.slot - (node.count - 1) / 2) * L.gapB;
  return o === "h" ? { x: along, y: across + 14 } : { x: across, y: along };
}

function RoutingGraph({ orientation, fault }: { orientation: Orientation; fault: boolean }) {
  const L = LAYOUT[orientation];
  const route = fault ? ROUTE_FAULT : ROUTE_OK;
  const pos = (id: string) => place(NODES.find((n) => n.id === id)!, orientation);

  const d = route
    .map((id, i) => {
      const p = pos(id);
      return `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`;
    })
    .join(" ");

  const accent = fault ? "#fb923c" : "#34d399";
  const glow = fault ? "rgba(251,146,60,0.22)" : "rgba(52,211,153,0.2)";

  return (
    <svg
      viewBox={`0 0 ${L.w} ${L.h}`}
      className="h-auto w-full select-none"
      role="img"
      aria-label={
        fault
          ? "Routing graph: loom W2 failed, order rerouted through W4 and D3"
          : "Routing graph: optimal route through S1, W2, D2, F1, P1"
      }
    >
      {/* Stage labels */}
      {STAGES.map((s, i) =>
        orientation === "h" ? (
          <text
            key={s.label}
            x={L.padA + i * L.gapA}
            y={L.labelY}
            textAnchor="middle"
            className="fill-slate-400 font-mono text-[11px] uppercase tracking-[0.16em]"
          >
            {s.label}
          </text>
        ) : (
          <text
            key={s.label}
            x={8}
            y={L.padA + i * L.gapA + 4}
            className="fill-slate-500 font-mono text-[9px] uppercase tracking-[0.14em]"
          >
            {s.label}
          </text>
        )
      )}

      {/* Faint structural edges */}
      {EDGES.map(([a, b]) => {
        const p = pos(a);
        const q = pos(b);
        const dead = fault && (a === FAILED || b === FAILED);
        return (
          <line
            key={`${a}-${b}`}
            x1={p.x}
            y1={p.y}
            x2={q.x}
            y2={q.y}
            stroke={dead ? "#f43f5e" : "#94a3b8"}
            strokeOpacity={dead ? 0.35 : 0.13}
            strokeWidth={1}
            strokeDasharray={dead ? "3 4" : undefined}
          />
        );
      })}

      {/* Active route — remounted on change so it re-threads itself */}
      <g key={fault ? "fault" : "ok"}>
        <path d={d} fill="none" stroke={glow} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
        <path
          d={d}
          pathLength={1}
          fill="none"
          stroke={accent}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="route-draw"
        />
        <circle r={4.5} fill="#fff" className="route-dot">
          <animateMotion dur="3.2s" repeatCount="indefinite" path={d} begin="0.9s" />
        </circle>
      </g>

      {/* Nodes */}
      {NODES.map((n) => {
        const p = place(n, orientation);
        const edge = n.id === "START" || n.id === "END";
        const down = fault && n.id === FAILED;
        const active = route.includes(n.id);
        const stroke = down ? "#f43f5e" : active ? accent : "#334155";
        const fill = down ? "#2a0f19" : active ? "#10151d" : "#0b0f16";
        return (
          <g key={n.id} transform={`translate(${p.x} ${p.y})`}>
            {down && (
              <rect
                x={-L.nodeW / 2 - 4}
                y={-L.nodeH / 2 - 4}
                width={L.nodeW + 8}
                height={L.nodeH + 8}
                rx={14}
                fill="none"
                stroke="#f43f5e"
                strokeWidth={1.2}
                className="fault-pulse"
              />
            )}
            <rect
              x={-L.nodeW / 2}
              y={-L.nodeH / 2}
              width={L.nodeW}
              height={L.nodeH}
              rx={edge ? L.nodeH / 2 : 10}
              fill={fill}
              stroke={stroke}
              strokeWidth={active || down ? 1.6 : 1}
              style={{ transition: "stroke 0.6s ease, fill 0.6s ease" }}
            />
            <text
              y={4}
              textAnchor="middle"
              className="font-mono text-[11px] font-semibold"
              fill={down ? "#fda4af" : active ? "#f8fafc" : "#64748b"}
            >
              {edge ? (n.id === "START" ? "IN" : "OUT") : n.id}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function IncidentStage() {
  const [fault, setFault] = useState(false);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => setFault((f) => !f), 5200);
    return () => clearInterval(t);
  }, [auto]);

  const choose = (next: boolean) => {
    setAuto(false);
    setFault(next);
  };

  const route = fault ? ROUTE_FAULT : ROUTE_OK;

  return (
    <div className="relative">
      {/* Ambient glow that shifts with system state */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-x-8 -top-10 bottom-0 -z-10 blur-3xl transition-colors duration-1000 ${
          fault
            ? "bg-[radial-gradient(60%_60%_at_50%_30%,rgba(249,115,22,0.22),transparent_70%)]"
            : "bg-[radial-gradient(60%_60%_at_50%_30%,rgba(16,185,129,0.16),transparent_70%)]"
        }`}
      />

      {/* Floating live-status chips (desktop) */}
      <div
        key={`chip-a-${fault}`}
        className="chip-pop pointer-events-none absolute -left-3 top-28 z-20 hidden xl:block"
      >
        <div className="chip-float flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#0E121A]/90 px-3.5 py-2.5 shadow-2xl shadow-black/50 backdrop-blur-xl">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              fault ? "bg-rose-500/15 text-rose-300" : "bg-emerald-500/15 text-emerald-300"
            }`}
          >
            {fault ? <AlertTriangle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          </span>
          <div>
            <div className="text-xs font-semibold text-white">
              {fault ? "Loom W2 offline" : "All machines nominal"}
            </div>
            <div className="font-mono text-[10px] text-slate-500">{fault ? "02:14 AM · mid-order" : "Plant 01 · live"}</div>
          </div>
        </div>
      </div>

      <div
        key={`chip-b-${fault}`}
        className="chip-pop pointer-events-none absolute -right-3 bottom-24 z-20 hidden xl:block"
        style={{ animationDelay: "120ms" }}
      >
        <div className="chip-float flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#0E121A]/90 px-3.5 py-2.5 shadow-2xl shadow-black/50 backdrop-blur-xl" style={{ animationDelay: "-3s" }}>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500/15 text-orange-300">
            <Zap className="h-3.5 w-3.5" />
          </span>
          <div>
            <div className="text-xs font-semibold text-white">
              {fault ? "Re-planned in 0.15 ms" : "A* · 12 nodes expanded"}
            </div>
            <div className="font-mono text-[10px] text-slate-500">{fault ? "$675 penalty avoided" : "Cost $1,298 · optimal"}</div>
          </div>
        </div>
      </div>

      <div className="stage-border rounded-[29px] p-px shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]">
      <div className="overflow-hidden rounded-[28px] bg-[#0A0D13]">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="relative flex h-2 w-2 shrink-0">
              {fault && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-70" />}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${fault ? "bg-orange-400" : "bg-emerald-400"}`}
              />
            </span>
            <span className="truncate font-mono text-[11px] tracking-wide text-slate-400">
              PLANT 01 <span className="text-slate-600">/</span> ORD-1041{" "}
              <span className="hidden text-slate-600 sm:inline">/</span>{" "}
              <span className="hidden sm:inline">Export cotton · 180 GSM</span>
            </span>
          </div>

          <div
            role="group"
            aria-label="Scenario"
            className="inline-flex rounded-full border border-white/10 bg-black/40 p-0.5 font-mono text-[11px]"
          >
            <button
              type="button"
              onClick={() => choose(false)}
              aria-pressed={!fault}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold transition ${
                !fault ? "bg-emerald-400 text-slate-950" : "text-slate-400 hover:text-white"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Running
            </button>
            <button
              type="button"
              onClick={() => choose(true)}
              aria-pressed={fault}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold transition ${
                fault ? "bg-orange-500 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Break W2
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_300px]">
          {/* Graph */}
          <div className="relative px-3 py-5 sm:px-6 sm:py-6">
            <div className="hidden sm:block">
              <RoutingGraph orientation="h" fault={fault} />
            </div>
            <div className="mx-auto max-w-[360px] sm:hidden">
              <RoutingGraph orientation="v" fault={fault} />
            </div>
          </div>

          {/* Readout */}
          <aside className="flex flex-col justify-between gap-6 border-t border-white/[0.07] p-5 sm:p-6 lg:border-l lg:border-t-0">
            <div>
              <div
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${
                  fault ? "bg-orange-500/15 text-orange-300" : "bg-emerald-500/15 text-emerald-300"
                }`}
              >
                {fault ? "Fault detected · re-planned" : "Optimal route · A*"}
              </div>

              <p className="mt-4 text-[15px] leading-relaxed text-slate-300" aria-live="polite">
                {fault
                  ? "Rapier loom W2 went down mid-order. Finished spinning is kept — only the remaining stages are re-searched."
                  : "A* picks the cheapest feasible path through the mill, respecting every fabric and machine constraint."}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-1 font-mono text-[11px] text-slate-500">
                {route.slice(1, -1).map((id, i, arr) => (
                  <React.Fragment key={id}>
                    <span
                      className={
                        fault && i === 0
                          ? "text-slate-400"
                          : fault
                          ? "text-orange-300"
                          : "text-emerald-300"
                      }
                    >
                      {id}
                    </span>
                    {i < arr.length - 1 && <span className="text-slate-700">→</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-5 border-t border-white/[0.07] pt-5">
              <div>
                <dt className="text-[11px] text-slate-500">Lead time</dt>
                <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">
                  {fault ? "40.15h" : "38.40h"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-500">Re-plan</dt>
                <dd className="mt-1 inline-flex items-center gap-1 font-mono text-xl font-semibold tabular-nums text-white">
                  <Zap className={`h-4 w-4 ${fault ? "text-orange-400" : "text-slate-600"}`} />
                  {fault ? "0.15ms" : "—"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[11px] text-slate-500">SLA penalty avoided</dt>
                <dd
                  className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                    fault ? "text-emerald-300" : "text-slate-600"
                  }`}
                >
                  {fault ? "$675" : "$0 at risk"}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => choose(!fault)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.08] lg:hidden"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {fault ? "Restore W2" : "Simulate W2 failure"}
            </button>
          </aside>
        </div>
      </div>
      </div>
    </div>
  );
}
