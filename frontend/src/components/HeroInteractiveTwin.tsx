"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { AlertTriangle, CheckCircle2, Zap } from "lucide-react";
import { Tilt3DCard } from "@/components/Tilt3DCard";

const MINI_NODES = [
  { id: "S1", x: 34, y: 56 },
  { id: "W2", x: 112, y: 28 },
  { id: "W4", x: 112, y: 84 },
  { id: "D2", x: 194, y: 28 },
  { id: "D3", x: 194, y: 84 },
  { id: "F1", x: 274, y: 56 },
  { id: "P1", x: 346, y: 56 },
] as const;

export function HeroInteractiveTwin() {
  const [faultMode, setFaultMode] = useState(true);
  const [autoCycle, setAutoCycle] = useState(true);

  useEffect(() => {
    if (!autoCycle) return;
    const t = setInterval(() => {
      setFaultMode((prev) => !prev);
    }, 4500);
    return () => clearInterval(t);
  }, [autoCycle]);

  const activeRoute = faultMode
    ? ["S1", "W4", "D3", "F1", "P1"]
    : ["S1", "W2", "D2", "F1", "P1"];

  const routePoints = activeRoute
    .map((id) => MINI_NODES.find((n) => n.id === id))
    .filter(Boolean)
    .map((n) => `${n!.x},${n!.y}`)
    .join(" ");

  const svgPathD = activeRoute
    .map((id, i) => {
      const n = MINI_NODES.find((m) => m.id === id);
      return n ? `${i === 0 ? "M" : "L"} ${n.x} ${n.y}` : "";
    })
    .join(" ");

  return (
    <Tilt3DCard intensity={5}>
      <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0A0D14] shadow-[0_36px_90px_-20px_rgba(0,0,0,0.85)]">
        {/* Atmospheric Mill Photo Layer */}
        <div className="relative flex min-h-[320px] w-full flex-col justify-between gap-3 p-4 sm:min-h-[370px] sm:gap-4 sm:p-5">
          <Image
            src="/images/hero-textile-mill.jpg"
            alt="ThreadPath AI digital twin textile mill"
            fill
            priority
            className="object-cover opacity-55 transition-transform duration-1000"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#080A0F]/80 via-[#080A0F]/45 to-[#080A0F]" />

          {/* Subtle Radial Status Glow */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -right-12 top-6 h-48 w-48 rounded-full blur-[70px] transition-colors duration-700 ${
              faultMode ? "bg-[#EA580C]/25" : "bg-emerald-500/20"
            }`}
          />

          {/* Top Controls & Scenario Toggle */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/55 px-2.5 py-1 font-mono text-[10px] font-bold text-slate-200 backdrop-blur-md">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  faultMode ? "animate-ping bg-orange-400" : "bg-emerald-400"
                }`}
              />
              PLANT 01 · DIGITAL TWIN
            </span>

            <div className="flex items-center rounded-full border border-white/15 bg-black/60 p-0.5 font-mono text-[10px] backdrop-blur-md">
              <button
                type="button"
                onClick={() => {
                  setAutoCycle(false);
                  setFaultMode(false);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold transition ${
                  !faultMode
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                Optimal
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoCycle(false);
                  setFaultMode(true);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold transition ${
                  faultMode
                    ? "bg-[#EA580C] text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <AlertTriangle className="h-3 w-3" />
                W2 Fault
              </button>
            </div>
          </div>

          {/* Live Overlay Holographic Graph Schematic */}
          <div className="relative z-10 rounded-2xl border border-white/10 bg-black/50 px-3 py-2.5 backdrop-blur-md">
            <svg
              viewBox="0 0 380 112"
              className="h-auto w-full select-none"
              aria-label="Live Hero Routing Path"
            >
              {/* Static faint structural edges */}
              {[
                ["S1", "W2"],
                ["S1", "W4"],
                ["W2", "D2"],
                ["W4", "D3"],
                ["D2", "F1"],
                ["D3", "F1"],
                ["F1", "P1"],
              ].map(([u, v]) => {
                const a = MINI_NODES.find((m) => m.id === u)!;
                const b = MINI_NODES.find((m) => m.id === v)!;
                const broken = faultMode && (u === "W2" || v === "W2");
                return (
                  <line
                    key={`${u}-${v}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={broken ? "#f43f5e" : "#334155"}
                    strokeWidth={broken ? 1.5 : 1.1}
                    strokeDasharray={broken ? "4 3" : undefined}
                    opacity={broken ? 0.7 : 0.55}
                  />
                );
              })}

              {/* Glowing Active Spline */}
              <polyline
                points={routePoints}
                fill="none"
                stroke={faultMode ? "rgba(234,88,12,0.28)" : "rgba(16,185,129,0.28)"}
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={routePoints}
                fill="none"
                stroke={faultMode ? "#fb923c" : "#34d399"}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-thread-flow"
              />

              {/* Moving Shuttle Energy Dot */}
              <circle r={4} fill={faultMode ? "#fb923c" : "#34d399"}>
                <animateMotion dur="2.8s" repeatCount="indefinite" path={svgPathD} />
              </circle>

              {/* Fault Shockwave on W2 */}
              {faultMode && (
                <circle
                  cx={112}
                  cy={28}
                  r={18}
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth={1.3}
                >
                  <animate attributeName="r" from="12" to="24" dur="1.6s" repeatCount="indefinite" />
                  <animate
                    attributeName="opacity"
                    from="0.85"
                    to="0"
                    dur="1.6s"
                    repeatCount="indefinite"
                  />
                </circle>
              )}

              {MINI_NODES.map((n) => {
                const isDown = faultMode && n.id === "W2";
                const isActive = activeRoute.includes(n.id);
                return (
                  <g key={n.id}>
                    <rect
                      x={n.x - 16}
                      y={n.y - 11}
                      width={32}
                      height={22}
                      rx={6}
                      fill={
                        isDown
                          ? "#2c1018"
                          : isActive
                          ? faultMode
                            ? "#29140b"
                            : "#08291d"
                          : "#111622"
                      }
                      stroke={
                        isDown
                          ? "#f43f5e"
                          : isActive
                          ? faultMode
                            ? "#fb923c"
                            : "#34d399"
                          : "#334155"
                      }
                      strokeWidth={isActive || isDown ? 1.8 : 1}
                    />
                    <text
                      x={n.x}
                      y={n.y + 3.5}
                      textAnchor="middle"
                      fill={isDown ? "#fda4af" : isActive ? "#ffffff" : "#64748b"}
                      className="font-mono text-[9px] font-bold"
                    >
                      {isDown ? "W2!" : n.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Crisp Telemetry Footer Strip */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/65 px-3.5 py-2.5 font-mono backdrop-blur-xl sm:px-4 sm:py-3">
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400">
                ORD-1041 · {activeRoute.join(" → ")}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs font-bold text-white sm:text-sm">
                <Zap className={`h-3.5 w-3.5 shrink-0 ${faultMode ? "text-orange-400" : "text-emerald-400"}`} />
                {faultMode ? "40.15h · Bypassed in 0.15ms" : "38.40h · Optimal A*"}
              </div>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-[10px] text-slate-400">SLA IMPACT</div>
              <div className="text-xs font-extrabold text-emerald-400 sm:text-sm">
                {faultMode ? "$675 Saved" : "$1,298 Optimal"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Tilt3DCard>
  );
}
