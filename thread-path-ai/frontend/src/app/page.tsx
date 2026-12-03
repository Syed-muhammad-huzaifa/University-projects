import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bot,
  ChevronRight,
  Factory,
  Layers,
  ShieldAlert,
  Sparkles,
  Zap,
} from "lucide-react";
import { HeroDigitalTwin } from "@/components/HeroDigitalTwin";
import { LandingInteractiveShowcase } from "@/components/LandingInteractiveShowcase";
import { LandingMotionShell } from "@/components/LandingMotionShell";

const MILL_STAGES = [
  { step: "01", title: "Spinning", spec: "Ring S1 · Rotor S2", detail: "Yarn count & tensile capacity" },
  { step: "02", title: "Weaving", spec: "Air-Jet · Rapier · Shuttleless", detail: "Warp-tension & reed constraints" },
  { step: "03", title: "Dyeing", spec: "Jet · Eco-Batch · Vat", detail: "Vessel batch limits & chemistry" },
  { step: "04", title: "Finishing", spec: "Heat-Set F1 · Sanforize F2", detail: "Thermal profile & shrinkage" },
  { step: "05", title: "Packing", spec: "Roll P1 · Export Bale P2", detail: "Dispatch cutoff verification" },
];

const COMPAT_MATRIX = [
  { fabric: "Export Cotton", rule: "Full plant compatibility", excluded: "None" },
  { fabric: "Indigo Denim", rule: "High-tension coarse warp", excluded: "W1 Air-Jet" },
  { fabric: "Polyester Blend", rule: "Thermal heat-set required", excluded: "S2, D3, F2" },
  { fabric: "Organic Linen", rule: "Eco-certified wet processing", excluded: "D3 Vat" },
];

const AGENTS = [
  {
    title: "Planner Agent",
    role: "01 · Order Allocation",
    tools: ["inspect_factory_status", "compare_routing_algorithms"],
    badge: "text-emerald-800 bg-emerald-50 border-emerald-200",
    desc: "Evaluates incoming work orders against live queue backlogs and fiber rules, then benchmarks all four routing algorithms.",
  },
  {
    title: "Recovery Agent",
    role: "02 · Mid-Order Fault Response",
    tools: ["trigger_breakdown_recovery"],
    badge: "text-[#9A3412] bg-orange-50 border-orange-200",
    desc: "Isolates failed looms or dyeing vessels, preserves completed upstream stages, and reruns A* in sub-milliseconds.",
  },
  {
    title: "Explainer Agent",
    role: "03 · Supervisor Shift Reporting",
    tools: ["structured_shift_brief"],
    badge: "text-blue-800 bg-blue-50 border-blue-200",
    desc: "Translates route telemetry, OEE shifts, and SLA savings into exportable Markdown reports grounded strictly in tool data.",
  },
];

export default function LandingPage() {
  return (
    <LandingMotionShell>
      <div className="min-h-screen overflow-x-hidden bg-[#FAF9F7] text-slate-900">
        {/* Sticky Swiss Navbar */}
        <header className="sticky top-0 z-40 border-b border-stone-200/90 bg-white/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-5 sm:py-3.5">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#C2410C] text-white shadow-sm sm:h-9 sm:w-9">
                <Factory className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <div className="truncate">
                <span className="font-mono text-xs font-bold tracking-tight text-slate-900 sm:text-sm">
                  THREADPATH.AI
                </span>
                <span className="ml-2 hidden rounded-full border border-stone-200 bg-[#FAF9F7] px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 sm:inline-block">
                  PLANT 01 MES
                </span>
              </div>
            </div>

            <nav className="hidden items-center gap-7 text-xs font-semibold text-slate-600 md:flex">
              <a href="#floor" className="transition hover:text-[#C2410C]">
                Mill Floor
              </a>
              <a href="#pipeline" className="transition hover:text-[#C2410C]">
                Process Chain
              </a>
              <a href="#engine" className="transition hover:text-[#C2410C]">
                Routing Engine
              </a>
              <a href="#agents" className="transition hover:text-[#C2410C]">
                AI Agents
              </a>
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900 sm:px-3.5 sm:py-2"
              >
                Sign In
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 rounded-lg bg-[#C2410C] px-2.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#9A3412] sm:gap-1.5 sm:px-3.5 sm:py-2"
              >
                <span className="hidden sm:inline">Open Console</span>
                <span className="sm:hidden">Console</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </header>

        {/* Hero Section with Signature Animated Thread Waves + Interactive Digital Twin */}
        <section className="bg-tech-grid relative overflow-hidden border-b border-stone-200 bg-[#FAF9F7]">
          {/* Subtle decorative thread waves inspired by ThreadPath brand */}
          <svg
            viewBox="0 0 1200 420"
            className="pointer-events-none absolute right-0 top-0 h-full w-full opacity-45"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 540 60 Q 760 20 960 95 T 1220 70"
              fill="none"
              stroke="#fb923c"
              strokeWidth="1.5"
            />
            <path
              d="M 500 130 Q 740 190 950 140 T 1220 175"
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="1.5"
            />
            <path
              d="M 560 220 Q 780 185 980 245 T 1220 220"
              fill="none"
              stroke="#fdba74"
              strokeWidth="1.2"
            />
          </svg>

          <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-5 sm:py-14 lg:grid-cols-12 lg:gap-10 lg:py-20">
            <div className="min-w-0 space-y-6 lg:col-span-5">
              <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-3.5 py-1 font-mono text-[11px] font-semibold text-[#9A3412] shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C2410C] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#C2410C]" />
                </span>
                TEXTILE MES · INTELLIGENT ROUTING &amp; RECOVERY
              </div>

              <h1 className="hero-stagger text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] text-slate-900 sm:text-5xl">
                Keep Every Loom Moving When Lines{" "}
                <span className="text-[#C2410C]">Break Mid-Order.</span>
              </h1>

              <p className="hero-stagger text-[15px] leading-relaxed text-slate-600">
                ThreadPath AI models spinning, weaving, dyeing, and finishing floors as a live
                constraint graph—rerouting unplanned equipment failures in under a millisecond
                while protecting export ship cutoffs.
              </p>

              <div className="hero-stagger flex flex-wrap gap-3 pt-1">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/15 transition hover:-translate-y-0.5 hover:bg-slate-800"
                >
                  Launch Operations Console
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:-translate-y-0.5 hover:border-stone-400"
                >
                  Create Account
                </Link>
              </div>

              <div className="hero-stagger grid grid-cols-3 gap-2 border-t border-stone-200 pt-5 sm:gap-4">
                <div>
                  <div className="font-mono text-base font-bold text-slate-900 sm:text-lg">0.15 ms</div>
                  <div className="text-[10px] text-slate-500 sm:text-[11px]">A* Reroute Latency</div>
                </div>
                <div>
                  <div className="font-mono text-base font-bold text-[#C2410C] sm:text-lg">4.5 hrs</div>
                  <div className="text-[10px] text-slate-500 sm:text-[11px]">Downtime Avoided</div>
                </div>
                <div>
                  <div className="font-mono text-base font-bold text-emerald-700 sm:text-lg">14 Units</div>
                  <div className="text-[10px] text-slate-500 sm:text-[11px]">Live Mill Graph</div>
                </div>
              </div>
            </div>

            <div className="hero-card-reveal min-w-0 lg:col-span-7">
              <HeroDigitalTwin />
            </div>
          </div>
        </section>

        {/* Visual Textile Floor Showcase with Floating Live Telemetry Chips */}
        <section id="floor" className="reveal-group mx-auto max-w-7xl px-5 py-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C2410C]">
                Smart Mill Infrastructure
              </div>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Production Control Built for Real Mill Operations
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-slate-600">
              Synchronize high-speed continuous spinning and weaving lines with capacity-bounded
              dyeing vessels and thermal stenter finishing.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="reveal-item group overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:shadow-lg">
              <div className="relative h-64 w-full overflow-hidden">
                <Image
                  src="/images/spinning-weaving.jpg"
                  alt="Automated spinning frames and weaving looms"
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/20" />
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 font-mono text-[10px] font-bold text-slate-900 shadow-sm backdrop-blur">
                  STAGES 01–02 · S1–S2 &amp; W1–W4
                </span>
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-white">
                  <span className="font-mono font-bold">Rapier W2 · High-Speed W4</span>
                  <span className="rounded-md bg-emerald-500/90 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    95–145 kWh/1k
                  </span>
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-lg font-bold text-slate-900">
                  Continuous Spinning &amp; Multi-Loom Weaving
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Routes orders across Ring Spinning (S1), Open-End Rotor (S2), Air-Jet (W1),
                  Rapier (W2), Shuttleless (W3), and High-Speed Looms (W4) while avoiding
                  high-queue bottlenecks and incompatible yarn tension.
                </p>
              </div>
            </div>

            <div className="reveal-item group overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:shadow-lg">
              <div className="relative h-64 w-full overflow-hidden">
                <Image
                  src="/images/dyeing-finishing.jpg"
                  alt="Industrial jet dyeing vats and thermal stenter finishing"
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/20" />
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 font-mono text-[10px] font-bold text-[#9A3412] shadow-sm backdrop-blur">
                  STAGES 03–05 · D1–D3, F1–F2, DF1 &amp; P1–P2
                </span>
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-white">
                  <span className="font-mono font-bold">Eco-Batch D2 · Stenter F1</span>
                  <span className="rounded-md bg-[#C2410C]/95 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    Batch Cap 6k–8k m
                  </span>
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-lg font-bold text-slate-900">
                  Batch Wet Processing &amp; Thermal Stenter Finishing
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Models vessel batch capacities (6,000–8,000m) with automatic multi-batch
                  changeover costs, Peak vs. Off-Peak energy tariffs, and thermal heat-setting
                  requirements before final roll inspection and dispatch.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5-Stage Mill Pipeline Strip */}
        <section id="pipeline" className="reveal-group border-y border-stone-200 bg-[#F3F0EA] py-12">
          <div className="mx-auto max-w-7xl px-5">
            <div className="mb-6 flex items-center justify-between">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500">
                End-to-End Textile Process Chain
              </div>
              <div className="font-mono text-xs font-bold text-[#C2410C]">
                5 Synchronized Stages
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {MILL_STAGES.map((st, idx) => (
                <div
                  key={st.step}
                  className="reveal-item relative rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-[#C2410C]/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#C2410C]">
                      {st.step}
                    </span>
                    {idx < MILL_STAGES.length - 1 && (
                      <ChevronRight className="hidden h-4 w-4 text-slate-400 lg:block" />
                    )}
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-slate-900">{st.title}</h3>
                  <div className="mt-0.5 font-mono text-[11px] font-medium text-slate-700">
                    {st.spec}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">{st.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Before/After + Algorithm Explorer + Constraints Bento */}
        <section id="engine" className="reveal-group mx-auto max-w-7xl space-y-8 px-5 py-16">
          <LandingInteractiveShowcase />

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="reveal-item rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-7">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-[#C2410C]" />
                <h3 className="text-base font-bold text-slate-900">
                  Fiber-to-Machine Compatibility Matrix
                </h3>
              </div>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {COMPAT_MATRIX.map((row) => (
                  <div
                    key={row.fabric}
                    className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{row.fabric}</div>
                      <div className="text-[11px] text-slate-500">{row.rule}</div>
                    </div>
                    <span className="self-start rounded border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-700 sm:self-center">
                      {row.excluded}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="reveal-item flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <ShieldAlert className="h-5 w-5 text-rose-600" />
                  <Zap className="h-5 w-5 text-emerald-600" />
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">
                  Real-Time Energy &amp; SLA Penalty Optimization
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Every search edge factors electrical and thermal kWh draw, peak grid tariffs,
                  batch vessel changeovers, and late-shipment SLA penalties ($150/hr).
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl border border-stone-200 bg-[#FAF9F7] px-3.5 py-2.5 font-mono text-xs">
                <span className="text-slate-600">Typical Recovery Gain</span>
                <span className="font-bold text-emerald-700">+$675 Saved / Incident</span>
              </div>
            </div>
          </div>
        </section>

        {/* Agentic Supervision + Sample Shift Brief Preview */}
        <section
          id="agents"
          className="reveal-group border-y border-stone-200 bg-[#F3F0EA] py-16"
        >
          <div className="mx-auto max-w-7xl px-5">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#C2410C]">
                  <Bot className="h-4 w-4" />
                  Agentic Operations Layer
                </div>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Three Specialized Agents Backing Every Shift
                </h2>
              </div>
              <div className="flex items-center gap-2 font-mono text-xs text-slate-600">
                <Activity className="h-4 w-4 text-emerald-600" />
                Tool-grounded outputs · Zero hallucinated metrics
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {AGENTS.map((ag) => (
                <div
                  key={ag.title}
                  className="reveal-item flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div>
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${ag.badge}`}
                    >
                      {ag.role}
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-slate-900">{ag.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{ag.desc}</p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-stone-200 pt-3 font-mono text-[10px] text-slate-600">
                    {ag.tools.map((t) => (
                      <span key={t} className="rounded border border-stone-200 bg-[#FAF9F7] px-2 py-0.5">
                        {t}()
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Live Supervisor Brief Sample Output */}
            <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-slate-900">
                  <Sparkles className="h-4 w-4 text-[#C2410C]" />
                  SAMPLE EXPLAINER AGENT BRIEF · ORD-1041 RECOVERY
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                  Verified Tool Output
                </span>
              </div>
              <div className="grid gap-3 font-mono text-xs text-slate-700 md:grid-cols-3">
                <div className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-3">
                  <span className="text-[10px] text-slate-500">RECOVERED PATH</span>
                  <div className="mt-1 font-bold text-emerald-800">
                    START → S1 → W4 → D3 → F1 → P1 → END
                  </div>
                </div>
                <div className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-3">
                  <span className="text-[10px] text-slate-500">SCHEDULE &amp; DELTA</span>
                  <div className="mt-1 font-bold text-slate-900">
                    40.15h (+1.75h) · Beats 42h Cutoff
                  </div>
                </div>
                <div className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-3">
                  <span className="text-[10px] text-slate-500">COST &amp; SLA SAVINGS</span>
                  <div className="mt-1 font-bold text-[#C2410C]">
                    $1,327 (+$29) · $675 Penalty Saved
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Executive CTA */}
        <section className="mx-auto max-w-7xl px-5 py-16">
          <div className="relative overflow-hidden rounded-3xl bg-slate-900 p-8 text-white shadow-xl sm:p-12">
            <Image
              src="/images/hero-textile-mill.jpg"
              alt="Smart textile plant floor"
              fill
              className="object-cover opacity-25"
            />
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
              <div className="max-w-xl">
                <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Ready to run the live factory control room?
                </h2>
                <p className="mt-2 text-sm text-slate-300">
                  Sign in as Plant Supervisor to route customer work orders, inject machine faults,
                  and animate search playback across all 14 units.
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-[#C2410C] px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-[#9A3412]"
              >
                Enter Control Room
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Clean Footer */}
        <footer className="border-t border-stone-200 bg-white py-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-slate-500">
            <div className="flex items-center gap-2 font-mono font-semibold text-slate-800">
              <Factory className="h-4 w-4 text-[#C2410C]" />
              THREADPATH.AI · Textile Production Routing &amp; Recovery MES
            </div>
            <div>
              Shuja Shamim · Syed Muhammad Huzaifa · Aseem Raheem · Abdullah Qureshi
            </div>
          </div>
        </footer>
      </div>
    </LandingMotionShell>
  );
}
