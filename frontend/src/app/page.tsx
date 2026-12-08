import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Factory } from "lucide-react";
import { EditorialFloorChapter } from "@/components/EditorialFloorChapter";
import { EditorialWorkbench } from "@/components/EditorialWorkbench";
import { HeroInteractiveTwin } from "@/components/HeroInteractiveTwin";
import { HeroLoomCanvas } from "@/components/HeroLoomCanvas";
import { LandingMotionShell } from "@/components/LandingMotionShell";
import { LandingStartupWorkflow } from "@/components/LandingStartupWorkflow";
import { ScrollThreadIndicator } from "@/components/ScrollThreadIndicator";
import { Tilt3DCard } from "@/components/Tilt3DCard";
import { XRayComparisonSlider } from "@/components/XRayComparisonSlider";

const AGENTS = [
  {
    index: "01",
    title: "Planner Agent",
    tag: "ORDER ALLOCATION",
    image: "/images/spinning-weaving.jpg",
    imgPos: "object-center",
    tools: ["inspect_factory_status()", "compare_routing_algorithms()"],
    desc: "Benchmarks BFS, DFS, UCS & A* against live mill queues.",
  },
  {
    index: "02",
    title: "Recovery Agent",
    tag: "FAULT RESPONSE",
    image: "/images/hero-textile-mill.jpg",
    imgPos: "object-center",
    tools: ["trigger_breakdown_recovery()"],
    desc: "Preserves finished upstream yarn and reroutes in < 1 ms.",
  },
  {
    index: "03",
    title: "Explainer Agent",
    tag: "SHIFT BRIEFING",
    image: "/images/dyeing-finishing.jpg",
    imgPos: "object-right",
    tools: ["tool_grounded_shift_brief()"],
    desc: "Generates Gemini handover briefs grounded strictly in tool JSON.",
  },
];

const TICKER_ITEMS = [
  "ORD-1041 · EXPORT COTTON 180 GSM",
  "A* REROUTE LATENCY · 0.148 MS",
  "MID-ORDER PREFIX PRESERVED · START → S1",
  "SLA PENALTY AVOIDED · $675 / INCIDENT",
  "4 CLASSICAL ENGINES · BFS · DFS · UCS · A*",
  "GEMINI 2.5 · TOOL-GROUNDED AGENTS",
];

export default function LandingPage() {
  return (
    <LandingMotionShell>
      <ScrollThreadIndicator />
      <div className="min-h-screen overflow-x-hidden bg-[#FAF9F7] text-slate-900">
        {/* Minimal Obsidian-Glass Header */}
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080A0F]/85 text-white backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <Link href="/" className="flex shrink-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C2410C] text-white">
                <Factory className="h-4 w-4" />
              </div>
              <span className="whitespace-nowrap font-mono text-xs font-bold tracking-wider sm:text-sm">
                THREADPATH.AI
              </span>
            </Link>

            <nav className="hidden items-center gap-5 whitespace-nowrap text-xs font-medium text-slate-300 md:flex lg:gap-8">
              <a href="#floor" className="transition hover:text-white">
                Mill Floor
              </a>
              <a href="#engine" className="transition hover:text-white">
                Workbench
              </a>
              <a href="#architecture" className="transition hover:text-white">
                State Space
              </a>
              <a href="#agents" className="transition hover:text-white">
                AI Agents
              </a>
            </nav>

            <div className="flex shrink-0 items-center gap-2.5">
              <Link
                href="/login"
                className="rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-white/50 hover:text-white"
              >
                Sign In
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C2410C] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#9A3412]"
              >
                <span className="hidden sm:inline">Open Console</span>
                <span className="sm:hidden">Console</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </header>

        {/* Hero: Full-Bleed Architectural Canvas + Living Textile Loom Thread Field */}
        <section className="relative overflow-hidden bg-[#080A0F] text-white">
          <HeroLoomCanvas />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#080A0F]/40 via-transparent to-[#080A0F]"
          />

          <div className="relative z-10 mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-20">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Editorial Hero Statement */}
              <div className="min-w-0 space-y-5 lg:col-span-6">
                <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-orange-300 backdrop-blur-md">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-500" />
                  </span>
                  AUTONOMOUS TEXTILE MES · GEMINI 2.5
                </div>

                <h1 className="hero-stagger text-[34px] font-extrabold leading-[1.03] tracking-[-0.04em] text-white sm:text-5xl lg:text-[60px]">
                  When a Loom Fails at 2 AM,{" "}
                  <span className="font-serif italic font-normal text-orange-400">
                    your shipment
                  </span>{" "}
                  <span className="bg-gradient-to-r from-orange-400 via-[#EA580C] to-emerald-400 bg-clip-text text-transparent">
                    doesn&apos;t.
                  </span>
                </h1>

                <p className="hero-stagger max-w-md text-sm leading-relaxed text-slate-300 sm:text-base">
                  Optimal A* textile routing and sub-millisecond mid-order breakdown recovery.
                </p>

                <div className="hero-stagger flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C2410C] px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-orange-950/50 transition duration-300 hover:-translate-y-0.5 hover:bg-[#9A3412]"
                  >
                    Launch Operations Console
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href="#engine"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur transition duration-300 hover:border-white/40 hover:bg-white/10"
                  >
                    Interactive Graph Workbench
                    <ArrowUpRight className="h-4 w-4 text-orange-400" />
                  </a>
                </div>
              </div>

              {/* Right Interactive 3D Hero Digital Twin Viewport */}
              <div className="hero-card-reveal perspective-stage min-w-0 lg:col-span-6">
                <HeroInteractiveTwin />
              </div>
            </div>

            {/* Clean Architectural Metrics Bar (100% Symmetric on Mobile & Desktop) */}
            <div className="hero-stagger mt-12 grid grid-cols-2 border-t border-white/10 pt-7 lg:mt-16 lg:grid-cols-4">
              <div className="border-b border-r border-white/10 pb-5 pr-4 lg:border-b-0 lg:pb-0">
                <div className="font-mono text-2xl font-extrabold text-white sm:text-3xl">
                  0.15 ms
                </div>
                <div className="mt-1 text-xs text-slate-400">A* Fault Recovery</div>
              </div>
              <div className="border-b border-white/10 pb-5 pl-4 sm:pl-6 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
                <div className="font-mono text-2xl font-extrabold text-orange-400 sm:text-3xl">
                  4 Engines
                </div>
                <div className="mt-1 text-xs text-slate-400">BFS, DFS, UCS &amp; A*</div>
              </div>
              <div className="border-r border-white/10 pr-4 pt-5 lg:px-6 lg:pt-0">
                <div className="font-mono text-2xl font-extrabold text-emerald-400 sm:text-3xl">
                  3 Agents
                </div>
                <div className="mt-1 text-xs text-slate-400">Gemini Tool-Grounded</div>
              </div>
              <div className="pl-4 pt-5 sm:pl-6 lg:pt-0">
                <div className="font-mono text-2xl font-extrabold text-white sm:text-3xl">
                  4.5 hrs
                </div>
                <div className="mt-1 text-xs text-slate-400">Downtime Eliminated</div>
              </div>
            </div>
          </div>

          {/* Seamless Industrial Marquee Strip */}
          <div className="relative z-10 overflow-hidden border-t border-white/10 bg-black/50 py-3">
            <div className="animate-marquee flex items-center gap-8 font-mono text-[11px] font-semibold tracking-widest text-slate-400">
              {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
                <span key={`${idx}-${item}`} className="inline-flex items-center gap-8 whitespace-nowrap">
                  <span>{item}</span>
                  <span className="text-[#EA580C]">/</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Chapter [01]: Sticky Editorial Textile Mill Showcase */}
        <EditorialFloorChapter />

        {/* Chapter [01.5]: Interactive Floor X-Ray Before & After Curtain */}
        <XRayComparisonSlider />

        {/* Chapter [02–03]: Interactive Dark Workbench + 4 Algorithms Compared */}
        <EditorialWorkbench />

        {/* Chapter [04]: Problem Formulation Ledger + Guardrail Terminal */}
        <LandingStartupWorkflow />

        {/* Chapter [05]: Three Controlled AI Agents (Interactive 3D Spotlight Cards) */}
        <section id="agents" className="reveal-group bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-10 flex flex-col justify-between gap-4 border-b border-stone-200 pb-6 md:flex-row md:items-end">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C2410C]">
                  [05] Gemini Multi-Agent Fleet
                </div>
                <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-4xl">
                  Three Agents.{" "}
                  <span className="font-serif italic font-normal text-[#C2410C]">
                    Zero Guesswork.
                  </span>
                </h2>
              </div>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#C2410C] hover:underline"
              >
                Open Gemini Command Center
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {AGENTS.map((ag) => (
                <Tilt3DCard key={ag.index} intensity={3.5}>
                  <div className="reveal-item group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-[#FAF9F7] p-4 transition-all duration-300 hover:border-stone-300 hover:bg-white hover:shadow-xl">
                    <div>
                      <div className="relative mb-4 h-36 w-full overflow-hidden rounded-xl bg-slate-900">
                        <Image
                          src={ag.image}
                          alt={ag.title}
                          fill
                          className={`object-cover ${ag.imgPos} opacity-80 transition duration-500 group-hover:scale-105`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between font-mono text-[10px] text-white">
                          <span className="rounded bg-[#C2410C] px-1.5 py-0.5 font-bold text-white">
                            {ag.index}
                          </span>
                          <span className="tracking-wider text-emerald-300">{ag.tag}</span>
                        </div>
                      </div>
                      <h3 className="text-lg font-extrabold tracking-tight text-slate-900">
                        {ag.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{ag.desc}</p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5 border-t border-stone-200/80 pt-3 font-mono text-[10px] text-emerald-800">
                      {ag.tools.map((t) => (
                        <span key={t} className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </Tilt3DCard>
              ))}
            </div>
          </div>
        </section>

        {/* Full-Bleed Cinematic Finale CTA */}
        <section className="relative overflow-hidden bg-[#080A0F] py-20 text-white sm:py-28">
          <Image
            src="/images/hero-textile-mill.jpg"
            alt="Textile plant production line"
            fill
            className="parallax-media object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080A0F] via-[#080A0F]/65 to-[#080A0F]/85" />

          <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-orange-400">
              READY FOR LIVE PRESENTATION
            </div>
            <h2 className="mt-4 text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-5xl">
              Step Inside the{" "}
              <span className="font-serif italic font-normal text-orange-400">
                Control Room.
              </span>
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-slate-300 sm:text-base">
              Route live customer orders, simulate breakdowns, and query Gemini Risk Copilot.
            </p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C2410C] px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-orange-950/50 transition hover:-translate-y-0.5 hover:bg-[#9A3412]"
              >
                Enter Control Room
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:border-white/50"
              >
                Create Operator Account
              </Link>
            </div>
          </div>
        </section>

        {/* Minimal Swiss Editorial Footer */}
        <footer className="border-t border-white/10 bg-[#080A0F] py-8 text-slate-400">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-xs sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-2 font-mono font-semibold text-white">
              <Factory className="h-4 w-4 text-[#EA580C]" />
              THREADPATH.AI · Textile Production Routing &amp; Recovery MES
            </div>
            <div className="font-mono text-[11px] text-slate-400">
              Shuja Shamim · Syed Muhammad Huzaifa · Aseem Raheem · Abdullah Qureshi
            </div>
          </div>
        </footer>
      </div>
    </LandingMotionShell>
  );
}
