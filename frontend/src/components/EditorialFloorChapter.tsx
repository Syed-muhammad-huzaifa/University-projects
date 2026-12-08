"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { Tilt3DCard } from "@/components/Tilt3DCard";

const CHAPTER_STAGES = [
  {
    num: "01",
    title: "Spinning",
    hall: "Hall A",
    nodes: ["S1", "S2"],
    image: "/images/spinning-weaving.jpg",
    imgPos: "object-center",
    metric: "110–450 GSM",
    speed: "1.1–1.4h",
    energy: "95–110 kWh",
    rule: "Polyester skips Rotor S2",
  },
  {
    num: "02",
    title: "Weaving",
    hall: "Shed B",
    nodes: ["W1", "W2", "W3", "W4"],
    image: "/images/hero-textile-mill.jpg",
    imgPos: "object-left",
    metric: "4 Parallel Looms",
    speed: "1.45–2.5h",
    energy: "115–145 kWh",
    rule: "Denim warp skips Air-Jet W1",
  },
  {
    num: "03",
    title: "Dyeing",
    hall: "Hall C",
    nodes: ["D1", "D2", "D3"],
    image: "/images/dyeing-finishing.jpg",
    imgPos: "object-left",
    metric: "6k–8k Vessels",
    speed: "1.6–2.1h",
    energy: "195–260 kWh",
    rule: "Linen skips chemical Vat D3",
  },
  {
    num: "04",
    title: "Finishing",
    hall: "Hall D",
    nodes: ["F1", "F2", "DF1"],
    image: "/images/dyeing-finishing.jpg",
    imgPos: "object-right",
    metric: "Heat-Set & Shrink",
    speed: "1.2–2.6h",
    energy: "130–340 kWh",
    rule: "Polyester locks Stenter F1",
  },
  {
    num: "05",
    title: "Packing",
    hall: "Dispatch E",
    nodes: ["P1", "P2"],
    image: "/images/hero-textile-mill.jpg",
    imgPos: "object-right",
    metric: "SLA Cutoff Gate",
    speed: "0.8–1.0h",
    energy: "38–40 kWh",
    rule: "4-point QC verifies export cutoff",
  },
];

export function EditorialFloorChapter() {
  const [activeIdx, setActiveIdx] = useState(1);
  const [autoTour, setAutoTour] = useState(true);

  useEffect(() => {
    if (!autoTour) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % CHAPTER_STAGES.length);
    }, 3400);
    return () => clearInterval(timer);
  }, [autoTour]);

  const current = CHAPTER_STAGES[activeIdx];

  return (
    <section
      id="floor"
      className="relative overflow-hidden border-b border-stone-200 bg-[#FAF9F7] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Clean Minimal Header */}
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-stone-300/70 pb-6 sm:flex-row sm:items-end">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C2410C]">
              [01] Plant Pipeline
            </div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-slate-900 sm:text-4xl">
              Five Mill Stages.{" "}
              <span className="font-serif italic font-normal text-[#C2410C]">
                Living Flow.
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-bold tracking-widest text-slate-400">
              {current.num} / 05
            </span>
            <button
              type="button"
              onClick={() => setAutoTour((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 font-mono text-[11px] font-bold transition-all duration-300 ${
                autoTour
                  ? "border-[#C2410C] bg-[#C2410C] text-white shadow-md shadow-orange-950/15"
                  : "border-stone-300 bg-white text-slate-700 hover:border-slate-500"
              }`}
            >
              {autoTour ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {autoTour ? "Touring" : "Auto-Tour"}
            </button>
          </div>
        </div>

        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Sticky 3D Cinema Viewport with Smooth Crossfade Stack */}
          <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-6">
            <Tilt3DCard intensity={4}>
              <div className="relative flex min-h-[340px] w-full flex-col justify-between gap-4 overflow-hidden rounded-3xl border border-stone-300/60 bg-slate-950 p-4 shadow-[0_32px_70px_-18px_rgba(15,23,42,0.45)] sm:min-h-[420px] sm:p-5">
                {/* All 5 stage photos mounted for seamless zero-flicker crossfade */}
                {CHAPTER_STAGES.map((st, idx) => (
                  <Image
                    key={st.num}
                    src={st.image}
                    alt={st.title}
                    fill
                    className={`object-cover ${st.imgPos} transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      idx === activeIdx
                        ? "scale-[1.03] opacity-90"
                        : "pointer-events-none scale-110 opacity-0"
                    }`}
                  />
                ))}
                <div className="absolute inset-0 bg-gradient-to-t from-[#07090E] via-[#07090E]/35 to-[#07090E]/45" />

                {/* Minimal Top Bar + Smooth Progress Segments */}
                <div className="relative z-10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="inline-flex items-center gap-2 rounded-full bg-black/55 px-3 py-1 font-bold tracking-wider text-orange-300 backdrop-blur-md">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#EA580C] shadow-[0_0_8px_#EA580C]" />
                      {current.hall.toUpperCase()}
                    </span>
                    <span className="rounded-full border border-white/15 bg-black/50 px-3 py-1 font-semibold text-white backdrop-blur-md">
                      {current.metric}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {CHAPTER_STAGES.map((st, idx) => (
                      <button
                        key={`seg-${st.num}`}
                        type="button"
                        onClick={() => {
                          setAutoTour(false);
                          setActiveIdx(idx);
                        }}
                        aria-label={`Select ${st.title}`}
                        className="group relative h-1 flex-1 overflow-hidden rounded-full bg-white/20"
                      >
                        <span
                          className={`block h-full rounded-full transition-all duration-500 ease-out ${
                            idx === activeIdx
                              ? "w-full bg-[#EA580C] shadow-[0_0_10px_#EA580C]"
                              : idx < activeIdx
                              ? "w-full bg-emerald-400/75"
                              : "w-0 group-hover:w-full group-hover:bg-white/40"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Minimal Glass Footer HUD (Zero Bloat) */}
                <div className="relative z-10 rounded-2xl border border-white/15 bg-black/55 p-4 text-white backdrop-blur-xl transition-all duration-500 sm:p-5">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-orange-300">
                        RULE · {current.rule}
                      </div>
                      <div className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                        {current.title}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 font-mono">
                      <div className="text-left sm:text-right">
                        <div className="text-[10px] text-slate-400">THROUGHPUT</div>
                        <div className="text-sm font-bold text-white">{current.speed}</div>
                      </div>
                      <div className="h-7 w-px bg-white/15" />
                      <div className="text-left sm:text-right">
                        <div className="text-[10px] text-slate-400">POWER</div>
                        <div className="text-sm font-bold text-emerald-400">{current.energy}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Tilt3DCard>
          </div>

          {/* Right Continuous Kinetic Thread Spine */}
          <div className="relative min-w-0 lg:col-span-6">
            {/* Vertical Connecting Thread Line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-8 left-[22px] top-8 hidden w-px bg-gradient-to-b from-stone-200 via-[#C2410C]/40 to-stone-200 sm:block"
            />

            <div className="space-y-3">
              {CHAPTER_STAGES.map((st, idx) => {
                const active = idx === activeIdx;
                return (
                  <button
                    key={st.num}
                    type="button"
                    onClick={() => {
                      setAutoTour(false);
                      setActiveIdx(idx);
                    }}
                    onMouseEnter={() => {
                      setAutoTour(false);
                      setActiveIdx(idx);
                    }}
                    className={`group relative flex w-full items-center gap-4 rounded-2xl border p-3.5 text-left transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-4 ${
                      active
                        ? "translate-x-1 border-stone-300/90 bg-white shadow-[0_18px_40px_-20px_rgba(15,23,42,0.22)] sm:translate-x-2"
                        : "border-transparent bg-transparent hover:bg-white/70"
                    }`}
                  >
                    {/* Kinetic Spine Indicator Dot */}
                    <span
                      className={`relative z-10 hidden h-3 w-3 shrink-0 rounded-full border-2 transition-all duration-500 sm:block ${
                        active
                          ? "scale-125 border-[#C2410C] bg-[#C2410C] shadow-[0_0_0_5px_rgba(194,65,12,0.14)]"
                          : "border-stone-300 bg-[#FAF9F7] group-hover:border-[#C2410C]/60"
                      }`}
                    />

                    {/* Compact Stage Thumbnail */}
                    <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-slate-900 sm:h-16 sm:w-20">
                      <Image
                        src={st.image}
                        alt={st.title}
                        fill
                        className={`object-cover ${st.imgPos} transition-all duration-700 ${
                          active
                            ? "scale-105 opacity-100"
                            : "opacity-60 grayscale group-hover:opacity-90 group-hover:grayscale-0"
                        }`}
                      />
                      <span className="absolute left-1.5 top-1 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white backdrop-blur-sm">
                        {st.num}
                      </span>
                    </div>

                    {/* Clean Typography + Node Tokens Only */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={`text-lg font-extrabold tracking-tight transition-colors duration-300 sm:text-xl ${
                            active ? "text-slate-950" : "text-slate-500 group-hover:text-slate-900"
                          }`}
                        >
                          {st.title}
                        </h3>
                        <ArrowUpRight
                          className={`h-4 w-4 shrink-0 transition-all duration-300 ${
                            active
                              ? "translate-x-0.5 -translate-y-0.5 text-[#C2410C]"
                              : "text-stone-300 group-hover:text-slate-600"
                          }`}
                        />
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {st.nodes.map((node) => (
                          <span
                            key={node}
                            className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold transition-colors duration-300 ${
                              active
                                ? "bg-slate-900 text-white"
                                : "bg-stone-200/70 text-slate-600"
                            }`}
                          >
                            {node}
                          </span>
                        ))}
                        {active && (
                          <span className="ml-1 font-mono text-[10px] font-semibold text-[#C2410C]">
                            · {st.hall}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
