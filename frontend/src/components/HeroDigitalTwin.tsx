"use client";

import React, { useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, RotateCcw, Zap } from "lucide-react";

type FabricKey = "cotton" | "polyester" | "denim";

const FABRIC_CONFIG: Record<
  FabricKey,
  {
    label: string;
    orderCode: string;
    client: string;
    cutoff: string;
    healthyPath: string[];
    recoveredPath: string[];
    healthyTime: string;
    recoveredTime: string;
    healthyCost: string;
    recoveredCost: string;
    incompatible: string[];
    rule: string;
  }
> = {
  cotton: {
    label: "Export Cotton",
    orderCode: "ORD-1041",
    client: "Sapphire Textile Export · 5,000m",
    cutoff: "42h Cutoff",
    healthyPath: ["START", "S1", "W2", "D2", "F1", "P1", "END"],
    recoveredPath: ["START", "S1", "W4", "D3", "F1", "P1", "END"],
    healthyTime: "38.40h",
    recoveredTime: "40.15h",
    healthyCost: "$1,298",
    recoveredCost: "$1,327",
    incompatible: [],
    rule: "All looms & dyeing vats compatible",
  },
  polyester: {
    label: "Polyester Blend",
    orderCode: "ORD-1043",
    client: "Nishat Performance · 4,000m",
    cutoff: "38h Cutoff",
    healthyPath: ["START", "S1", "W2", "D2", "F1", "P1", "END"],
    recoveredPath: ["START", "S1", "W4", "D1", "F1", "P1", "END"],
    healthyTime: "31.70h",
    recoveredTime: "33.50h",
    healthyCost: "$1,062",
    recoveredCost: "$1,148",
    incompatible: ["S2", "D3", "F2"],
    rule: "Requires Stenter F1 · S2, D3, F2 excluded",
  },
  denim: {
    label: "Indigo Denim",
    orderCode: "ORD-1042",
    client: "Crescent Denim Mills · 6,500m",
    cutoff: "54h Cutoff",
    healthyPath: ["START", "S2", "W2", "D2", "F1", "P1", "END"],
    recoveredPath: ["START", "S2", "W4", "D3", "F1", "P1", "END"],
    healthyTime: "49.10h",
    recoveredTime: "51.05h",
    healthyCost: "$1,740",
    recoveredCost: "$1,795",
    incompatible: ["W1"],
    rule: "High-tension warp · Air-Jet W1 excluded",
  },
};

const NODES: Record<string, { x: number; y: number; label: string }> = {
  START: { x: 42, y: 115, label: "IN" },
  S1: { x: 126, y: 68, label: "S1" },
  S2: { x: 126, y: 162, label: "S2" },
  W1: { x: 222, y: 40, label: "W1" },
  W2: { x: 222, y: 115, label: "W2" },
  W4: { x: 222, y: 185, label: "W4" },
  D1: { x: 320, y: 50, label: "D1" },
  D2: { x: 320, y: 115, label: "D2" },
  D3: { x: 320, y: 180, label: "D3" },
  F1: { x: 416, y: 80, label: "F1" },
  F2: { x: 416, y: 155, label: "F2" },
  P1: { x: 500, y: 115, label: "P1" },
  END: { x: 572, y: 115, label: "OUT" },
};

const EDGES: [string, string][] = [
  ["START", "S1"],
  ["START", "S2"],
  ["S1", "W1"],
  ["S1", "W2"],
  ["S1", "W4"],
  ["S2", "W2"],
  ["S2", "W4"],
  ["W1", "D1"],
  ["W1", "D2"],
  ["W2", "D1"],
  ["W2", "D2"],
  ["W2", "D3"],
  ["W4", "D1"],
  ["W4", "D3"],
  ["D1", "F1"],
  ["D2", "F1"],
  ["D2", "F2"],
  ["D3", "F1"],
  ["D3", "F2"],
  ["F1", "P1"],
  ["F2", "P1"],
  ["P1", "END"],
];

function isEdgeOnPath(u: string, v: string, path: string[]): boolean {
  for (let i = 0; i < path.length - 1; i++) {
    if (path[i] === u && path[i + 1] === v) return true;
  }
  return false;
}

export function HeroDigitalTwin() {
  const [fabric, setFabric] = useState<FabricKey>("cotton");
  const [w2Failed, setW2Failed] = useState<boolean>(true);

  const cfg = FABRIC_CONFIG[fabric];
  const activePath = w2Failed ? cfg.recoveredPath : cfg.healthyPath;
  const activeSet = new Set(activePath);
  const incompatSet = new Set(cfg.incompatible);

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-[0_24px_70px_-18px_rgba(15,23,42,0.14)] sm:p-5">
      {/* Top Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3.5">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs font-bold text-slate-900">
            <Activity className="h-4 w-4 text-[#C2410C]" />
            {cfg.orderCode} · {cfg.client}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">{cfg.rule}</div>
        </div>

        <button
          type="button"
          onClick={() => setW2Failed((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[11px] font-bold transition ${
            w2Failed
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              : "bg-[#C2410C] text-white shadow-sm hover:bg-[#9A3412]"
          }`}
        >
          {w2Failed ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Loom W2
            </>
          ) : (
            <>
              <AlertTriangle className="h-3.5 w-3.5" />
              Simulate W2 Fault
            </>
          )}
        </button>
      </div>

      {/* Fabric Grade Pill Switcher */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(FABRIC_CONFIG) as FabricKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFabric(key)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                fabric === key
                  ? "bg-slate-900 text-white"
                  : "border border-stone-200 bg-[#FAF9F7] text-slate-600 hover:border-stone-300 hover:text-slate-900"
              }`}
            >
              {FABRIC_CONFIG[key].label}
            </button>
          ))}
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
            w2Failed
              ? "border border-orange-200 bg-orange-50 text-[#C2410C]"
              : "border border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {w2Failed ? (
            <>
              <Zap className="h-3 w-3" /> A* RECOVERED IN 0.15ms
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3 w-3" /> OPTIMAL FLOW
            </>
          )}
        </span>
      </div>

      {/* Live Animated SVG Factory Graph */}
      <div className="mt-3 overflow-hidden rounded-xl border border-stone-200 bg-[#FAF9F7]">
        <svg
          viewBox="0 0 614 225"
          className="h-auto w-full select-none"
          aria-label="Interactive Textile Routing Simulator"
        >
          <defs>
            <pattern id="hero-swiss-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="#e7e5e4"
                strokeWidth="0.7"
              />
            </pattern>
          </defs>
          <rect width="614" height="225" fill="url(#hero-swiss-grid)" />

          {EDGES.map(([u, v]) => {
            const from = NODES[u];
            const to = NODES[v];
            const active = isEdgeOnPath(u, v, activePath);
            const oldBroken = w2Failed && !active && isEdgeOnPath(u, v, cfg.healthyPath);
            const blocked =
              incompatSet.has(u) ||
              incompatSet.has(v) ||
              (w2Failed && (u === "W2" || v === "W2"));

            if (active) return null;

            return (
              <line
                key={`${u}-${v}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={oldBroken ? "#dc2626" : blocked ? "#e7e5e4" : "#cbd5e1"}
                strokeWidth={oldBroken ? 1.8 : 1.2}
                strokeDasharray={oldBroken ? "5 4" : undefined}
                opacity={oldBroken ? 0.75 : blocked ? 0.65 : 0.9}
              />
            );
          })}

          {EDGES.map(([u, v]) => {
            const from = NODES[u];
            const to = NODES[v];
            if (!isEdgeOnPath(u, v, activePath)) return null;
            return (
              <g key={`act-${u}-${v}`}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={w2Failed ? "#fed7aa" : "#bbf7d0"}
                  strokeWidth={6}
                />
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={w2Failed ? "#c2410c" : "#059669"}
                  strokeWidth={2.8}
                  className="animate-thread-flow"
                />
              </g>
            );
          })}

          {Object.entries(NODES).map(([id, pos]) => {
            const isDown = w2Failed && id === "W2";
            const isIncompat = incompatSet.has(id);
            const isActive = activeSet.has(id);
            const isTerminal = id === "START" || id === "END";

            let fill = "#ffffff";
            let stroke = "#cbd5e1";
            let text = "#475569";

            if (isTerminal) {
              fill = "#0f172a";
              stroke = "#0f172a";
              text = "#ffffff";
            } else if (isDown) {
              fill = "#fef2f2";
              stroke = "#dc2626";
              text = "#b91c1c";
            } else if (isIncompat) {
              fill = "#f5f5f4";
              stroke = "#d6d3d1";
              text = "#a8a29e";
            } else if (isActive) {
              fill = w2Failed ? "#fff7ed" : "#ecfdf5";
              stroke = w2Failed ? "#c2410c" : "#059669";
              text = w2Failed ? "#9a3412" : "#065f46";
            }

            return (
              <g key={id}>
                <rect
                  x={pos.x - 20}
                  y={pos.y - 13}
                  width={40}
                  height={26}
                  rx={7}
                  fill={fill}
                  stroke={stroke}
                  strokeDasharray={isIncompat ? "3 2" : undefined}
                  strokeWidth={isActive || isDown ? 2 : 1.2}
                />
                <text
                  x={pos.x}
                  y={pos.y + 4}
                  textAnchor="middle"
                  fill={text}
                  className="font-mono text-[10px] font-bold"
                >
                  {isDown ? "W2!" : pos.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live Telemetry Strip */}
      <div className="mt-3.5 grid grid-cols-1 gap-2 text-center sm:grid-cols-3 sm:gap-2.5">
        <div className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-2.5">
          <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
            {w2Failed ? cfg.recoveredTime : cfg.healthyTime}
          </div>
          <div className="text-[10px] font-semibold text-emerald-700">{cfg.cutoff}</div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-2.5">
          <div className="font-mono text-base font-bold text-[#C2410C] tabular-nums">
            {w2Failed ? cfg.recoveredCost : cfg.healthyCost}
          </div>
          <div className="text-[10px] text-slate-500">Batch Route Cost</div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-2.5">
          <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
            {w2Failed ? "$675" : "92.4%"}
          </div>
          <div className="text-[10px] text-slate-500">
            {w2Failed ? "SLA Penalty Saved" : "Plant OEE"}
          </div>
        </div>
      </div>
    </div>
  );
}
