"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { AlertTriangle, CheckCircle2, MoveHorizontal, ShieldCheck } from "lucide-react";

type PersonaKey = "supervisor" | "director" | "evaluator";

const PERSONAS: Record<
  PersonaKey,
  {
    label: string;
    beforeMetric: string;
    beforeDetail: string;
    afterMetric: string;
    afterDetail: string;
  }
> = {
  supervisor: {
    label: "Shift Supervisor",
    beforeMetric: "4.5h Phone Calls",
    beforeDetail: "Manual floor checks across weaving sheds at 2 AM.",
    afterMetric: "0.15 ms Auto-Backup",
    afterDetail: "Preserves S1 spinning & routes straight onto Loom W4.",
  },
  director: {
    label: "Plant Director",
    beforeMetric: "+$675 SLA Risk",
    beforeDetail: "Late shipment cutoffs trigger air-freight & penalties.",
    afterMetric: "93.1% Live OEE",
    afterDetail: "Protects export ship dates & tracks Peak kWh tariffs.",
  },
  evaluator: {
    label: "AI Evaluator",
    beforeMetric: "Static Rules",
    beforeDetail: "Spreadsheets ignore heuristic h(n) and machine queues.",
    afterMetric: "12 vs 14 Nodes",
    afterDetail: "Admissible A* beats UCS expansions at identical cost.",
  },
};

export function XRayComparisonSlider() {
  const [splitPct, setSplitPct] = useState(52);
  const [persona, setPersona] = useState<PersonaKey>("supervisor");
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(8, Math.min(92, Math.round(raw))));
  };

  const p = PERSONAS[persona];

  return (
    <section className="border-b border-stone-200 bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-5 border-b border-stone-200 pb-6 lg:flex-row lg:items-end">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#C2410C]">
              [01.5] Floor X-Ray · Before &amp; After
            </div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-4xl">
              From Blind Spots to{" "}
              <span className="font-serif italic font-normal text-[#C2410C]">
                Sub-Millisecond
              </span>{" "}
              Resilience.
            </h2>
          </div>

          {/* Persona Selector */}
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(PERSONAS) as PersonaKey[]).map((key) => {
              const active = persona === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPersona(key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-slate-950 text-white shadow-sm"
                      : "border border-stone-300 bg-[#FAF9F7] text-slate-700 hover:border-slate-400"
                  }`}
                >
                  {PERSONAS[key].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile Quick Toggle (Avoids Scroll Conflict on Touchscreens) */}
        <div className="mb-3 flex items-center justify-between gap-2 sm:hidden">
          <button
            type="button"
            onClick={() => setSplitPct(85)}
            className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
              splitPct >= 60
                ? "bg-rose-600 text-white"
                : "border border-stone-300 bg-[#FAF9F7] text-slate-700"
            }`}
          >
            Legacy Floor (Before)
          </button>
          <button
            type="button"
            onClick={() => setSplitPct(15)}
            className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
              splitPct < 60
                ? "bg-emerald-600 text-white"
                : "border border-stone-300 bg-[#FAF9F7] text-slate-700"
            }`}
          >
            ThreadPath AI (After)
          </button>
        </div>

        {/* Draggable Photographic X-Ray Curtain */}
        <div
          ref={containerRef}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (dragging.current) updateFromClientX(e.clientX);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerLeave={() => {
            dragging.current = false;
          }}
          role="slider"
          aria-label="Before and after textile factory routing comparison"
          aria-valuemin={8}
          aria-valuemax={92}
          aria-valuenow={splitPct}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setSplitPct((v) => Math.max(8, v - 5));
            if (e.key === "ArrowRight") setSplitPct((v) => Math.min(92, v + 5));
          }}
          className="relative h-[300px] w-full cursor-ew-resize select-none overflow-hidden rounded-2xl border border-stone-300 bg-slate-950 shadow-2xl sm:h-[420px]"
        >
          {/* AFTER LAYER (Full Background) */}
          <div className="absolute inset-0">
            <Image
              src="/images/hero-textile-mill.jpg"
              alt="Optimized ThreadPath AI smart weaving mill"
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#061812]/85 via-slate-950/35 to-[#080A0F]/65" />

            {/* After Digital Twin HUD Overlay */}
            <div className="absolute right-3 top-3 rounded-full border border-emerald-400/40 bg-emerald-950/80 px-2.5 py-1 font-mono text-[9px] font-bold text-emerald-300 backdrop-blur-md sm:right-6 sm:top-6 sm:px-3 sm:text-[10px]">
              AFTER · THREADPATH AI
            </div>

            <div className="absolute bottom-3 right-3 max-w-[144px] rounded-xl border border-emerald-400/30 bg-slate-950/85 p-2.5 text-white backdrop-blur-md sm:bottom-6 sm:right-6 sm:max-w-xs sm:p-3.5">
              <div className="flex items-center gap-1 font-mono text-[9px] font-bold text-emerald-400 sm:text-[10px]">
                <CheckCircle2 className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                0.15 MS RECOVERY
              </div>
              <div className="mt-1 font-mono text-[10px] font-bold leading-snug sm:text-xs">
                S1→W4→D3→F1→P1
              </div>
              <div className="mt-0.5 text-[10px] text-slate-300 sm:text-[11px]">
                40.15h · $675 saved
              </div>
            </div>
          </div>

          {/* BEFORE LAYER (Clipped from Left) */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
          >
            <Image
              src="/images/spinning-weaving.jpg"
              alt="Unplanned downtime on legacy textile floor"
              fill
              className="object-cover grayscale contrast-125 brightness-75"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-rose-950/75 via-slate-950/55 to-slate-950/75" />

            <div className="absolute left-3 top-3 rounded-full border border-rose-400/40 bg-rose-950/85 px-2.5 py-1 font-mono text-[9px] font-bold text-rose-200 backdrop-blur-md sm:left-6 sm:top-6 sm:px-3 sm:text-[10px]">
              BEFORE · LEGACY FLOOR
            </div>

            <div className="absolute bottom-3 left-3 max-w-[144px] rounded-xl border border-rose-400/40 bg-slate-950/85 p-2.5 text-white backdrop-blur-md sm:bottom-6 sm:left-6 sm:max-w-xs sm:p-3.5">
              <div className="flex items-center gap-1 font-mono text-[9px] font-bold text-rose-400 sm:text-[10px]">
                <AlertTriangle className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                LOOM W2 STALLED
              </div>
              <div className="mt-1 font-mono text-[11px] font-bold text-rose-100 sm:text-sm">
                4.5h Shift Halt
              </div>
              <div className="mt-0.5 text-[10px] text-rose-200/80 sm:text-[11px]">
                Missed cutoff · +$675 loss
              </div>
            </div>
          </div>

          {/* Interactive Divider Handle */}
          <div
            style={{ left: `${splitPct}%` }}
            className="pointer-events-none absolute inset-y-0 z-20 -ml-0.5 w-0.5 bg-white shadow-[0_0_20px_rgba(255,255,255,0.9)]"
          >
            <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#C2410C] text-white shadow-xl">
              <MoveHorizontal className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Persona Proof Strip Under Curtain */}
        <div className="mt-6 grid divide-y divide-stone-200 border-b border-stone-200 pb-6 md:grid-cols-2 md:divide-x md:divide-y-0 md:pb-2">
          <div className="py-3 md:pr-8">
            <div className="font-mono text-[11px] font-bold uppercase text-rose-700">
              Legacy Reality · {p.beforeMetric}
            </div>
            <p className="mt-1 text-sm text-slate-600">{p.beforeDetail}</p>
          </div>
          <div className="py-3 md:pl-8">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              ThreadPath AI · {p.afterMetric}
            </div>
            <p className="mt-1 text-sm text-slate-800">{p.afterDetail}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
