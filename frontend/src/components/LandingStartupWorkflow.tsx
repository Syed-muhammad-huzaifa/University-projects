"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Code2,
  Cpu,
  GitBranch,
  Play,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const STATE_TOKENS = [
  {
    id: "state",
    symbol: "S",
    metric: "16 Nodes",
    label: "Live Mill Machines",
    tag: "START -> S · W · D · F · P -> END",
  },
  {
    id: "actions",
    symbol: "A(s)",
    metric: "32 Edges",
    label: "Active Transfers",
    tag: "Fiber & fault filtered live",
  },
  {
    id: "cost",
    symbol: "g + h",
    metric: "0.15 ms",
    label: "Admissible A*",
    tag: "Queue + power + stage h(n)",
  },
  {
    id: "goal",
    symbol: "END",
    metric: "SLA Gate",
    label: "Prefix Preserved",
    tag: "Zero scrap on mid-order fault",
  },
] as const;

export function LandingStartupWorkflow() {
  const [scenario, setScenario] = useState<"recovery" | "plan">("recovery");
  const [activeToken, setActiveToken] = useState<string>("cost");
  const [traceStep, setTraceStep] = useState<number>(3);
  const [approved, setApproved] = useState(false);
  const [showJson, setShowJson] = useState(false);

  const replayTrace = (nextScenario?: "recovery" | "plan") => {
    if (nextScenario) {
      setScenario(nextScenario);
      setApproved(false);
    }
    setTraceStep(1);
  };

  useEffect(() => {
    if (traceStep >= 3) return;
    const t = setTimeout(() => {
      setTraceStep((s) => Math.min(3, s + 1));
    }, 450);
    return () => clearTimeout(t);
  }, [traceStep]);

  const isRecovery = scenario === "recovery";

  return (
    <section
      id="architecture"
      className="reveal-group relative overflow-hidden border-b border-stone-200 bg-[#FAF9F7] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Clean Minimal Header */}
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-stone-300/70 pb-6 md:flex-row md:items-end">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C2410C]">
              [04] Gemini 2.5 + Graph Search
            </div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-slate-900 sm:text-4xl">
              Zero Hallucination.{" "}
              <span className="font-serif italic font-normal text-[#C2410C]">
                Verified by Search.
              </span>
            </h2>
          </div>

          <span className="font-mono text-xs font-semibold text-slate-500">
            Gemini orchestrates · Python graph computes
          </span>
        </div>

        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Interactive 2x2 Architectural Token Matrix (Zero Text Walls) */}
          <div className="grid min-w-0 grid-cols-2 gap-3.5 lg:col-span-5">
            {STATE_TOKENS.map((tok) => {
              const active = activeToken === tok.id;
              return (
                <button
                  key={tok.id}
                  type="button"
                  onMouseEnter={() => setActiveToken(tok.id)}
                  onClick={() => setActiveToken(tok.id)}
                  className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 sm:p-5 ${
                    active
                      ? "-translate-y-0.5 border-slate-900 bg-slate-950 text-white shadow-xl"
                      : "border-stone-300/80 bg-white text-slate-900 hover:border-stone-400"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                        active
                          ? "bg-[#C2410C] text-white"
                          : "bg-orange-50 text-[#C2410C]"
                      }`}
                    >
                      {tok.symbol}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full transition ${
                        active ? "bg-emerald-400 shadow-[0_0_8px_#34d399]" : "bg-stone-200"
                      }`}
                    />
                  </div>

                  <div className="mt-4 font-mono text-xl font-extrabold tracking-tight sm:text-2xl">
                    {tok.metric}
                  </div>
                  <div
                    className={`mt-1 text-xs font-semibold ${
                      active ? "text-slate-300" : "text-slate-600"
                    }`}
                  >
                    {tok.label}
                  </div>
                  <div
                    className={`mt-3 border-t pt-2 font-mono text-[10px] ${
                      active
                        ? "border-white/10 text-emerald-300"
                        : "border-stone-200 text-slate-400"
                    }`}
                  >
                    {tok.tag}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Live Gemini 2.5 Grounded Guardrail Visualizer */}
          <div className="min-w-0 lg:col-span-7">
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#090C12] p-5 text-white shadow-[0_32px_80px_-20px_rgba(9,12,18,0.65)] sm:p-6">
              {/* Ambient Aura */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#C2410C]/20 blur-[90px]"
              />

              {/* Top Controls */}
              <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#C2410C]/20 text-orange-400">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <div className="font-mono text-xs font-bold text-white">
                      Gemini 2.5 · Guardrail Stream
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => replayTrace("recovery")}
                    className={`rounded-full px-3 py-1 font-mono text-[11px] font-bold transition ${
                      isRecovery
                        ? "bg-[#C2410C] text-white"
                        : "bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    W2 Fault
                  </button>
                  <button
                    type="button"
                    onClick={() => replayTrace("plan")}
                    className={`rounded-full px-3 py-1 font-mono text-[11px] font-bold transition ${
                      !isRecovery
                        ? "bg-emerald-600 text-white"
                        : "bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    Order Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => replayTrace()}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[11px] font-semibold text-slate-200 transition hover:border-white/40"
                  >
                    <Play className="h-2.5 w-2.5" />
                    Replay
                  </button>
                </div>
              </div>

              {/* Animated 3-Step Horizontal Reasoning Rail */}
              <div className="relative mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  { step: 1, title: "Gemini Intent", sub: isRecovery ? "Isolate W2" : "5,000m Cotton", icon: Sparkles },
                  { step: 2, title: "Python A*", sub: "0.148 ms exact", icon: Cpu },
                  { step: 3, title: "Grounded Brief", sub: isRecovery ? "$675 saved" : "12 vs 14 nodes", icon: GitBranch },
                ].map((item) => {
                  const reached = traceStep >= item.step;
                  const current = traceStep === item.step;
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className={`rounded-xl border p-3 transition-all duration-500 ${
                        reached
                          ? current
                            ? "border-orange-400/60 bg-orange-500/10"
                            : "border-emerald-500/30 bg-emerald-500/10"
                          : "border-white/10 bg-white/[0.02] opacity-40"
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span className={reached ? "text-emerald-300" : "text-slate-500"}>
                          0{item.step}
                        </span>
                        <Icon
                          className={`h-3.5 w-3.5 ${
                            reached ? "text-orange-400" : "text-slate-600"
                          }`}
                        />
                      </div>
                      <div className="mt-1.5 text-xs font-bold text-white">{item.title}</div>
                      <div className="font-mono text-[10px] text-slate-400">{item.sub}</div>
                    </div>
                  );
                })}
              </div>

              {/* Compact Visual Route Readout */}
              <div className="relative mt-4 rounded-2xl border border-white/10 bg-black/50 p-4 font-mono">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-blue-300">
                    {isRecovery
                      ? "trigger_breakdown_recovery(failed='W2')"
                      : "compare_routing_algorithms(fabric='Cotton')"}
                  </span>
                  <span className="font-bold text-emerald-400">
                    {isRecovery ? "40.15h · $675 Saved" : "38.40h · $1,298"}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs font-bold">
                  {(isRecovery
                    ? ["START", "S1", "W4", "D3", "F1", "P1", "END"]
                    : ["START", "S1", "W2", "D2", "F1", "P1", "END"]
                  ).map((node, idx, arr) => (
                    <React.Fragment key={node}>
                      <span
                        className={`rounded-md px-2 py-0.5 ${
                          node === "W4" && isRecovery
                            ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50"
                            : "bg-white/10 text-white"
                        }`}
                      >
                        {node}
                      </span>
                      {idx < arr.length - 1 && (
                        <span className="text-[10px] text-orange-400">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {showJson && (
                <pre className="mt-3 overflow-x-auto rounded-xl border border-white/10 bg-black/70 p-3 font-mono text-[10px] leading-relaxed text-emerald-300">
                  {isRecovery
                    ? `{ "preserved": ["START","S1"], "rerouted": "W4->D3->F1->P1", "ms": 0.148, "sla_saved": 675 }`
                    : `{ "engine": "A*", "nodes": { "A*": 12, "UCS": 14, "BFS": 16, "DFS": 7 }, "cost": 1298 }`}
                </pre>
              )}

              {/* Bottom Sign-Off Strip */}
              <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Human sign-off required
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowJson((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 font-mono text-[11px] text-slate-200 transition hover:border-white/40"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    {showJson ? "Hide JSON" : "JSON"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setApproved(true)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                      approved
                        ? "bg-emerald-600 text-white"
                        : "bg-[#C2410C] text-white hover:bg-[#9A3412]"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {approved ? "Approved on Floor" : "Approve Route"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
