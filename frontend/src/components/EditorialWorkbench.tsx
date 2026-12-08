"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Play,
  RotateCcw,
  Zap,
} from "lucide-react";

type FabricKey = "cotton" | "polyester" | "denim";
type AlgoTab = "A*" | "UCS" | "BFS" | "DFS";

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
    client: "Sapphire Textile Export · 5,000m · 180 GSM",
    cutoff: "42h Ship Cutoff",
    healthyPath: ["START", "S1", "W2", "D2", "F1", "P1", "END"],
    recoveredPath: ["START", "S1", "W4", "D3", "F1", "P1", "END"],
    healthyTime: "38.40h",
    recoveredTime: "40.15h",
    healthyCost: "$1,298",
    recoveredCost: "$1,327",
    incompatible: [],
    rule: "All looms & dyeing vessels compatible · Preserves START -> S1 on fault",
  },
  polyester: {
    label: "Polyester Blend",
    orderCode: "ORD-1043",
    client: "Nishat Performance · 4,000m · 150 GSM",
    cutoff: "38h Ship Cutoff",
    healthyPath: ["START", "S1", "W2", "D2", "F1", "P1", "END"],
    recoveredPath: ["START", "S1", "W4", "D1", "F1", "P1", "END"],
    healthyTime: "31.70h",
    recoveredTime: "33.50h",
    healthyCost: "$1,062",
    recoveredCost: "$1,148",
    incompatible: ["S2", "D3", "F2"],
    rule: "Requires Thermal Stenter F1 · Excludes S2, D3 & Sanforize F2",
  },
  denim: {
    label: "Indigo Denim",
    orderCode: "ORD-1042",
    client: "Crescent Denim Mills · 6,500m · 380 GSM",
    cutoff: "54h Ship Cutoff",
    healthyPath: ["START", "S2", "W2", "D2", "F1", "P1", "END"],
    recoveredPath: ["START", "S2", "W4", "D3", "F1", "P1", "END"],
    healthyTime: "49.10h",
    recoveredTime: "51.05h",
    healthyCost: "$1,740",
    recoveredCost: "$1,795",
    incompatible: ["W1"],
    rule: "Coarse high-tension warp · Excludes delicate Air-Jet W1",
  },
};

const ALGO_DETAILS: Record<
  AlgoTab,
  {
    name: string;
    role: string;
    path: string[];
    expansion: string[];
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
    role: "Production Default · Optimal + Guided",
    path: ["START", "S1", "W2", "D2", "F1", "P1", "END"],
    expansion: ["START", "S1", "W2", "D2", "W4", "F1", "P1", "END"],
    time: "38.40h",
    cost: "$1,298",
    nodes: 12,
    runtime: "0.14 ms",
    summary:
      "Actual cost g(n) + reverse-Dijkstra h(n) guarantees lowest total cost in just 12 expansions.",
    barPct: 75,
  },
  UCS: {
    name: "Uniform Cost Search (Dijkstra Variant)",
    role: "Uninformed Optimal Benchmark",
    path: ["START", "S1", "W2", "D2", "F1", "P1", "END"],
    expansion: ["START", "S1", "S2", "W2", "W4", "W1", "D2", "D3", "F1", "P1", "END"],
    time: "38.40h",
    cost: "$1,298",
    nodes: 14,
    runtime: "0.11 ms",
    summary:
      "Expands lowest-weight frontier uniformly without heuristic—confirming A* optimal optimality.",
    barPct: 88,
  },
  BFS: {
    name: "Breadth-First Search (Minimum Stage Hops)",
    role: "Fewest Stage Transfers",
    path: ["START", "S1", "W4", "DF1", "P1", "END"],
    expansion: ["START", "S1", "S2", "W1", "W2", "W3", "W4", "D1", "D2", "D3", "DF1", "P1", "END"],
    time: "35.35h",
    cost: "$1,850",
    nodes: 16,
    runtime: "0.13 ms",
    summary:
      "Takes shortcut Continuous DF1 to minimize transfers, trading +$552 extra cost for speed.",
    barPct: 100,
  },
  DFS: {
    name: "Depth-First Search (Feasibility Enumerator)",
    role: "Reachability & Alternative Counter",
    path: ["START", "S1", "W1", "D1", "F1", "P1", "END"],
    expansion: ["START", "S1", "W1", "D1", "F1", "P1", "END"],
    time: "41.50h",
    cost: "$1,425",
    nodes: 7,
    runtime: "0.28 ms",
    summary:
      "Explores first valid branch to prove graph reachability and count all feasible mill routes.",
    barPct: 44,
  },
};

const STAGE_HEADERS = [
  { x: 42, label: "IN" },
  { x: 128, label: "SPIN" },
  { x: 230, label: "WEAVE" },
  { x: 334, label: "DYE" },
  { x: 432, label: "FINISH" },
  { x: 515, label: "PACK" },
  { x: 586, label: "OUT" },
];

const NODES: Record<string, { x: number; y: number; label: string; spec: string }> = {
  START: { x: 42, y: 122, label: "IN", spec: "Order Intake Gate" },
  S1: { x: 128, y: 74, label: "S1", spec: "Ring Frame S1 · $45/k · Q:1.0h" },
  S2: { x: 128, y: 170, label: "S2", spec: "Open-End Rotor S2 · $55/k · Q:2.5h" },
  W1: { x: 230, y: 48, label: "W1", spec: "Air-Jet Loom W1 · $70/k · Q:1.5h" },
  W2: { x: 230, y: 122, label: "W2", spec: "Rapier Loom W2 · $58/k · Service 6.5h" },
  W4: { x: 230, y: 192, label: "W4", spec: "High-Speed Loom W4 · $66/k · Q:0.5h" },
  D1: { x: 334, y: 56, label: "D1", spec: "Jet Dyeing D1 · $80/k · 260 kWh" },
  D2: { x: 334, y: 122, label: "D2", spec: "Eco-Batch D2 · $68/k · 195 kWh" },
  D3: { x: 334, y: 188, label: "D3", spec: "Vat Dyeing D3 · $64/k · 240 kWh" },
  F1: { x: 432, y: 86, label: "F1", spec: "Thermal Stenter F1 · $50/k" },
  F2: { x: 432, y: 164, label: "F2", spec: "Sanforizing F2 · $48/k" },
  P1: { x: 515, y: 122, label: "P1", spec: "Roll QC & Pack P1 · $30/k" },
  END: { x: 586, y: 122, label: "OUT", spec: "Export Dispatch Gate" },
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

export function EditorialWorkbench() {
  const [fabric, setFabric] = useState<FabricKey>("cotton");
  const [w2Failed, setW2Failed] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [pinnedNode, setPinnedNode] = useState<string | null>(null);
  const [activeAlgo, setActiveAlgo] = useState<AlgoTab>("A*");
  const [raceAnimating, setRaceAnimating] = useState(false);

  useEffect(() => {
    if (!raceAnimating) return;
    const t = setTimeout(() => setRaceAnimating(false), 700);
    return () => clearTimeout(t);
  }, [raceAnimating]);

  const cfg = FABRIC_CONFIG[fabric];
  const activePath = w2Failed ? cfg.recoveredPath : cfg.healthyPath;
  const activeSet = new Set(activePath);
  const incompatSet = new Set(cfg.incompatible);
  const algo = ALGO_DETAILS[activeAlgo];
  const pathPoints = activePath
    .map((id) => NODES[id])
    .filter(Boolean)
    .map((n) => `${n.x},${n.y}`)
    .join(" ");
  const svgMotionPath = activePath
    .map((id, idx) => {
      const n = NODES[id];
      return n ? `${idx === 0 ? "M" : "L"} ${n.x} ${n.y}` : "";
    })
    .join(" ");

  return (
    <section
      id="engine"
      className="relative overflow-hidden bg-[#090B10] py-16 text-white sm:py-24"
    >
      {/* Subtle Textile Texture Backdrop */}
      <Image
        src="/images/dyeing-finishing.jpg"
        alt="Industrial textile finishing facility texture"
        fill
        className="pointer-events-none object-cover opacity-[0.07] mix-blend-luminosity"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-[#C2410C]/15 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-80 w-80 rounded-full bg-emerald-500/10 blur-[120px]"
      />

      <div className="relative mx-auto max-w-7xl space-y-20 px-4 sm:px-6">
        {/* Part A: Live Reroute Workbench with Animated Yarn Pulse */}
        <div>
          <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-orange-400">
                [02] Interactive Routing Workbench
              </div>
              <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-4xl">
                Break Loom W2 Mid-Order.{" "}
                <span className="font-serif italic font-normal text-orange-400">
                  Watch A* Reroute.
                </span>
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setW2Failed((prev) => !prev)}
              className={`inline-flex shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-full px-4 py-2 font-mono text-xs font-bold transition md:self-auto ${
                w2Failed
                  ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                  : "bg-[#C2410C] text-white shadow-lg shadow-orange-950/50 hover:bg-[#9A3412]"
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
                  Trigger W2 Breakdown
                </>
              )}
            </button>
          </div>

          {/* Underline Fabric Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pt-4">
            <div className="flex flex-wrap gap-6">
              {(Object.keys(FABRIC_CONFIG) as FabricKey[]).map((key) => {
                const selected = fabric === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFabric(key)}
                    className={`border-b-2 pb-3 text-xs font-bold tracking-wide transition sm:text-sm ${
                      selected
                        ? "border-[#EA580C] text-white"
                        : "border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {FABRIC_CONFIG[key].label}
                  </button>
                );
              })}
            </div>
            <div className="pb-3 font-mono text-[11px] text-slate-400">
              {cfg.orderCode} · {cfg.client}
            </div>
          </div>

          {/* Schematic + Architectural Readout */}
          <div className="mt-6 grid items-center gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <div className="mb-3 flex flex-wrap items-center gap-1.5 sm:hidden">
                {activePath.map((node, i) => (
                  <React.Fragment key={`mob-wb-${node}`}>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold ${
                        node === "START" || node === "END"
                          ? "bg-white text-slate-950"
                          : w2Failed
                          ? "bg-[#C2410C] text-white"
                          : "bg-emerald-600 text-white"
                      }`}
                    >
                      {node}
                    </span>
                    {i < activePath.length - 1 && (
                      <ArrowRight className="h-3 w-3 text-slate-500" />
                    )}
                  </React.Fragment>
                ))}
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#0D1017] p-3 shadow-2xl sm:p-5">
                {/* Hover Spec Bar Inside Workbench */}
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-400">
                  <span>
                    {(hoveredNode ?? pinnedNode) && NODES[(hoveredNode ?? pinnedNode)!]
                      ? `INSPECT: ${NODES[(hoveredNode ?? pinnedNode)!].spec}`
                      : "Hover or tap any machine node to inspect speed, tariff & queue"}
                  </span>
                  <span className={w2Failed ? "text-orange-400" : "text-emerald-400"}>
                    {w2Failed ? "● BACKUP BYPASS ACTIVE" : "● OPTIMAL PATH"}
                  </span>
                </div>

                <svg
                  viewBox="0 0 628 232"
                  className="h-auto w-full select-none"
                  aria-label="Live Textile Factory Graph Workbench"
                >
                  <defs>
                    <filter id="wb-glow" x="-30%" y="-30%" width="160%" height="160%">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {STAGE_HEADERS.map((h) => (
                    <text
                      key={h.label}
                      x={h.x}
                      y={16}
                      textAnchor="middle"
                      fill="#64748b"
                      className="font-mono text-[8px] font-bold tracking-widest"
                    >
                      {h.label}
                    </text>
                  ))}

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
                        stroke={oldBroken ? "#f43f5e" : blocked ? "#1e293b" : "#334155"}
                        strokeWidth={oldBroken ? 1.8 : 1.1}
                        strokeDasharray={oldBroken ? "5 4" : undefined}
                        opacity={oldBroken ? 0.85 : blocked ? 0.45 : 0.75}
                      />
                    );
                  })}

                  {/* Glowing Active Route Polyline */}
                  {pathPoints && (
                    <polyline
                      points={pathPoints}
                      fill="none"
                      stroke={w2Failed ? "rgba(234,88,12,0.22)" : "rgba(16,185,129,0.22)"}
                      strokeWidth={9}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  )}

                  {EDGES.map(([u, v]) => {
                    const from = NODES[u];
                    const to = NODES[v];
                    if (!isEdgeOnPath(u, v, activePath)) return null;
                    return (
                      <line
                        key={`wb-act-${u}-${v}`}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke={w2Failed ? "#fb923c" : "#34d399"}
                        strokeWidth={2.5}
                        className="animate-thread-flow"
                      />
                    );
                  })}

                  {/* Luminous Flowing Shuttle Particle Along Active Route */}
                  {svgMotionPath && (
                    <circle
                      r={4.5}
                      fill={w2Failed ? "#fb923c" : "#34d399"}
                      filter="url(#wb-glow)"
                    >
                      <animateMotion dur="3.4s" repeatCount="indefinite" path={svgMotionPath} />
                    </circle>
                  )}

                  {/* Fault Pulse Ring on W2! */}
                  {w2Failed && (
                    <circle
                      cx={NODES.W2.x}
                      cy={NODES.W2.y}
                      r={24}
                      fill="none"
                      stroke="#f43f5e"
                      strokeWidth={1.5}
                      opacity={0.55}
                    >
                      <animate
                        attributeName="r"
                        from="18"
                        to="32"
                        dur="1.8s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        from="0.7"
                        to="0"
                        dur="1.8s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}

                  {Object.entries(NODES).map(([id, pos]) => {
                    const isDown = w2Failed && id === "W2";
                    const isIncompat = incompatSet.has(id);
                    const isActive = activeSet.has(id);
                    const isTerminal = id === "START" || id === "END";
                    const isHovered = (hoveredNode ?? pinnedNode) === id;

                    let fill = "#111622";
                    let stroke = "#334155";
                    let text = "#94a3b8";

                    if (isTerminal) {
                      fill = "#ffffff";
                      stroke = "#ffffff";
                      text = "#090b10";
                    } else if (isDown) {
                      fill = "#281119";
                      stroke = "#f43f5e";
                      text = "#fda4af";
                    } else if (isIncompat) {
                      fill = "#0d1017";
                      stroke = "#1e293b";
                      text = "#475569";
                    } else if (isActive) {
                      fill = w2Failed ? "#26160e" : "#0b241c";
                      stroke = w2Failed ? "#fb923c" : "#34d399";
                      text = "#ffffff";
                    }

                    return (
                      <g
                        key={id}
                        onMouseEnter={() => setHoveredNode(id)}
                        onMouseLeave={() => setHoveredNode(null)}
                        onClick={() => setPinnedNode((prev) => (prev === id ? null : id))}
                        className="cursor-pointer"
                      >
                        <rect
                          x={pos.x - 22}
                          y={pos.y - 14}
                          width={44}
                          height={28}
                          rx={7}
                          fill={fill}
                          stroke={isHovered ? "#ffffff" : stroke}
                          strokeDasharray={isIncompat ? "3 2" : undefined}
                          strokeWidth={isHovered || isActive || isDown ? 2 : 1.1}
                        />
                        <text
                          x={pos.x}
                          y={pos.y + 4}
                          textAnchor="middle"
                          fill={text}
                          className="font-mono text-[11px] font-bold"
                        >
                          {isDown ? "W2!" : pos.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Right Architectural Readout */}
            <div className="min-w-0 space-y-6 lg:col-span-4">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold">
                {w2Failed ? (
                  <span className="inline-flex items-center gap-1.5 text-orange-300">
                    <Zap className="h-3.5 w-3.5" /> RECOVERED IN 0.15 MS · $675 SAVED
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" /> NOMINAL OPTIMAL FLOW
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-6 border-y border-white/10 py-5">
                <div>
                  <div className="font-mono text-3xl font-extrabold tracking-tight text-white tabular-nums">
                    {w2Failed ? cfg.recoveredTime : cfg.healthyTime}
                  </div>
                  <div className="mt-1 text-xs text-emerald-400">{cfg.cutoff}</div>
                </div>
                <div>
                  <div className="font-mono text-3xl font-extrabold tracking-tight text-orange-400 tabular-nums">
                    {w2Failed ? cfg.recoveredCost : cfg.healthyCost}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">Batch Route Cost</div>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-300">
                <div className="font-mono text-[11px] text-slate-400">ACTIVE PRODUCTION PATH</div>
                <div className="font-mono text-xs font-semibold text-white">
                  {activePath.join(" → ")}
                </div>
                <p className="pt-1 text-xs leading-relaxed text-slate-400">{cfg.rule}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Part B: Live 4-Algorithm Race & Expansion Inspector */}
        <div className="border-t border-white/10 pt-14">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-400">
                [03] Four Classical AI Engines (From Scratch)
              </div>
              <h3 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-3xl">
                Compare BFS, DFS, UCS &amp; A*{" "}
                <span className="font-serif italic font-normal text-emerald-400">
                  Side-by-Side.
                </span>
              </h3>
            </div>

            <button
              type="button"
              onClick={() => setRaceAnimating(true)}
              className="inline-flex items-center gap-1.5 self-start rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-1.5 font-mono text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25 md:self-auto"
            >
              <Play className="h-3.5 w-3.5" />
              Replay 4-Engine Race
            </button>
          </div>

          {/* 4-Way Simultaneous Selector Rail */}
          <div className="mt-6 grid grid-cols-2 divide-y divide-white/10 border-y border-white/10 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            {(Object.keys(ALGO_DETAILS) as AlgoTab[]).map((tab) => {
              const item = ALGO_DETAILS[tab];
              const selected = activeAlgo === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveAlgo(tab)}
                  className={`p-4 text-left transition ${
                    selected ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono text-sm font-extrabold ${
                        selected ? "text-emerald-400" : "text-white"
                      }`}
                    >
                      {tab}
                    </span>
                    <span className="font-mono text-xs font-bold text-orange-400">
                      {item.cost}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-400">
                    {item.nodes} nodes · {item.time}
                  </div>
                  <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        tab === "A*" ? "bg-emerald-400" : "bg-orange-400/80"
                      }`}
                      style={{ width: raceAnimating ? "8%" : `${item.barPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid items-center gap-8 lg:grid-cols-12">
            <div className="min-w-0 space-y-4 lg:col-span-6">
              <div className="font-mono text-[11px] font-semibold text-orange-300">
                {algo.role}
              </div>
              <h4 className="text-xl font-bold text-white sm:text-2xl">{algo.name}</h4>
              <p className="text-sm leading-relaxed text-slate-300">{algo.summary}</p>

              {/* Selected Route Flow */}
              <div className="space-y-1.5 pt-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Final Route Selected
                </div>
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                  {algo.path.map((node, i) => (
                    <React.Fragment key={`${activeAlgo}-${node}`}>
                      <span
                        className={`rounded px-2 py-0.5 font-bold ${
                          node === "START" || node === "END"
                            ? "bg-white text-slate-950"
                            : activeAlgo === "A*"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-white/10 text-slate-200"
                        }`}
                      >
                        {node}
                      </span>
                      {i < algo.path.length - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>

            <div className="min-w-0 space-y-6 lg:col-span-6">
              <div className="grid grid-cols-2 gap-4 border-y border-white/10 py-5 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-white/10">
                <div className="sm:pr-3">
                  <div className="font-mono text-xl font-extrabold text-white sm:text-2xl">
                    {algo.time}
                  </div>
                  <div className="mt-1 font-mono text-[10px] uppercase text-slate-400">Time</div>
                </div>
                <div className="sm:px-3">
                  <div className="font-mono text-xl font-extrabold text-orange-400 sm:text-2xl">
                    {algo.cost}
                  </div>
                  <div className="mt-1 font-mono text-[10px] uppercase text-slate-400">Cost</div>
                </div>
                <div className="sm:px-3">
                  <div className="font-mono text-xl font-extrabold text-emerald-400 sm:text-2xl">
                    {algo.nodes}
                  </div>
                  <div className="mt-1 font-mono text-[10px] uppercase text-slate-400">
                    Nodes Checked
                  </div>
                </div>
                <div className="sm:pl-3">
                  <div className="font-mono text-xl font-extrabold text-slate-200 sm:text-2xl">
                    {algo.runtime}
                  </div>
                  <div className="mt-1 font-mono text-[10px] uppercase text-slate-400">Latency</div>
                </div>
              </div>

              {/* Search Expansion Sequence Preview */}
              <div>
                <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <span>Node Expansion Sequence ({activeAlgo})</span>
                  <span className="text-white">{algo.barPct}% vs BFS</span>
                </div>
                <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                  {algo.expansion.map((node, idx) => (
                    <span
                      key={`${activeAlgo}-exp-${idx}-${node}`}
                      className={`rounded border px-1.5 py-0.5 ${
                        algo.path.includes(node)
                          ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                          : "border-white/10 bg-white/5 text-slate-400"
                      }`}
                    >
                      {idx + 1}.{node}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
