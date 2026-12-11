import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bot, Network, ShieldCheck, Waypoints } from "lucide-react";
import { AlgoTable } from "@/components/landing/AlgoTable";
import { CountUp } from "@/components/landing/CountUp";
import { IncidentStage } from "@/components/landing/IncidentStage";
import { LogoMark, Wordmark } from "@/components/landing/Logo";
import { Reveal } from "@/components/landing/Reveal";
import { ScrollWords } from "@/components/landing/ScrollWords";
import { SpotlightCard } from "@/components/landing/SpotlightCard";
import { LandingMotionShell } from "@/components/LandingMotionShell";
import { ScrollThreadIndicator } from "@/components/ScrollThreadIndicator";

const STATS = [
  { to: 0.15, decimals: 2, prefix: "", unit: "ms", label: "to re-plan after a breakdown" },
  { to: 675, decimals: 0, prefix: "$", unit: "", label: "SLA penalty avoided per incident" },
  { to: 4, decimals: 0, prefix: "", unit: "", label: "search engines, written from scratch" },
  { to: 3, decimals: 0, prefix: "", unit: "", label: "tool-grounded AI agents" },
];

const STEPS = [
  {
    icon: Network,
    title: "Model the mill",
    body: "Five stages and every machine become a weighted directed graph — with fabric and capacity rules baked into the edges.",
  },
  {
    icon: Waypoints,
    title: "Search the best route",
    body: "BFS, DFS, UCS and A* race on the same live state. A* wins on cost and speed, so it runs production.",
  },
  {
    icon: ShieldCheck,
    title: "Recover mid-order",
    body: "When a machine dies, finished upstream work is preserved and only the remaining stages are re-planned.",
  },
];

const AGENTS = [
  {
    index: "01",
    title: "Planner",
    role: "Allocates orders",
    image: "/images/spinning-weaving.jpg",
    desc: "Benchmarks all four engines against live mill queues and picks the route to run.",
    tools: ["inspect_factory_status", "compare_routing_algorithms"],
  },
  {
    index: "02",
    title: "Recovery",
    role: "Responds to faults",
    image: "/images/hero-textile-mill.jpg",
    desc: "Keeps finished upstream yarn and re-routes the remainder in well under a millisecond.",
    tools: ["trigger_breakdown_recovery"],
  },
  {
    index: "03",
    title: "Explainer",
    role: "Briefs the shift",
    image: "/images/dyeing-finishing.jpg",
    desc: "Writes handover briefs in plain language, grounded strictly in tool output — never guesses.",
    tools: ["tool_grounded_shift_brief"],
  },
];

const NAV = [
  { href: "#how", label: "How it works" },
  { href: "#algorithms", label: "Algorithms" },
  { href: "#agents", label: "AI agents" },
];

const BUILT_ON = [
  "Next.js",
  "FastAPI",
  "Neon PostgreSQL",
  "OpenAI Agents SDK",
  "Gemini",
  "A* · UCS · BFS · DFS",
  "TypeScript",
  "Tailwind CSS",
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-orange-400">
      <span className="h-px w-6 bg-gradient-to-r from-transparent to-orange-400/70" />
      {children}
    </div>
  );
}

function Words({ text, start = 0 }: { text: string; start?: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <React.Fragment key={`${w}-${i}`}>
          <span className="word-in" style={{ ["--i" as string]: start + i }}>
            {w}
          </span>{" "}
        </React.Fragment>
      ))}
    </>
  );
}

export default function LandingPage() {
  return (
    <LandingMotionShell>
      <ScrollThreadIndicator />
      <div className="min-h-screen overflow-x-hidden bg-[#07090D] text-slate-200 selection:bg-orange-500/30 selection:text-white">
        {/* Floating nav */}
        <header className="fade-up fixed inset-x-0 top-3 z-40 px-3 sm:top-4 sm:px-6">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-full border border-white/10 bg-[#0B0E14]/70 py-2 pl-3 pr-2 shadow-[0_8px_30px_-8px_rgba(0,0,0,0.6)] backdrop-blur-xl">
            <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label="ThreadPath AI home">
              <LogoMark className="h-8 w-8 transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-105" />
              <Wordmark className="text-[15px]" />
            </Link>

            <nav className="hidden items-center gap-1 text-[13px] font-medium text-slate-400 md:flex">
              {NAV.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  className="rounded-full px-3.5 py-1.5 transition duration-300 hover:bg-white/[0.06] hover:text-white"
                >
                  {n.label}
                </a>
              ))}
            </nav>

            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                href="/login"
                className="rounded-full px-3.5 py-2 text-[13px] font-medium text-slate-300 transition hover:text-white"
              >
                Sign in
              </Link>
              <Link
                href="/dashboard"
                className="btn-sheen inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-slate-950 transition duration-300 hover:scale-[1.03]"
              >
                Console
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="relative isolate overflow-hidden pt-32 sm:pt-40">
          {/* Atmosphere: soft aurora mesh, swaying light beam, film grain */}
          <div aria-hidden="true" className="hero-mesh absolute inset-0 -z-10" />
          <div aria-hidden="true" className="hero-beam absolute left-1/2 top-[-120px] -z-10 h-[820px] w-[1100px] -translate-x-1/2" />
          <div aria-hidden="true" className="aurora -z-10 left-[6%] top-24 h-[380px] w-[380px] bg-orange-600/20" />
          <div
            aria-hidden="true"
            className="aurora -z-10 right-[4%] top-48 h-[340px] w-[340px] bg-emerald-500/[0.13]"
            style={{ animationDelay: "-9s" }}
          />
          <div
            aria-hidden="true"
            className="aurora -z-10 left-[38%] top-[-80px] h-[300px] w-[420px] bg-amber-400/10"
            style={{ animationDelay: "-5s" }}
          />
          <div aria-hidden="true" className="grain absolute inset-0 -z-10" />

          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
            <div
              className="fade-up inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-2 pr-3.5 text-xs font-medium text-slate-300 backdrop-blur"
              style={{ ["--d" as string]: "100ms" }}
            >
              <span className="rounded-full bg-orange-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-orange-300">
                New
              </span>
              Gemini-powered recovery copilot
              <ArrowRight className="h-3 w-3 text-slate-500" />
            </div>

            <h1 className="mt-7 text-balance text-[46px] font-bold leading-[1.02] tracking-[-0.045em] text-white sm:text-7xl lg:text-[92px]">
              <Words text="Looms break." />
              <br />
              <span className="word-in font-serif font-normal italic tracking-[-0.03em]" style={{ ["--i" as string]: 2 }}>
                <span className="text-shimmer">Shipments</span>
              </span>{" "}
              <span className="word-in font-serif font-normal italic tracking-[-0.03em]" style={{ ["--i" as string]: 3 }}>
                <span className="text-shimmer">don&apos;t.</span>
              </span>
            </h1>

            <p
              className="fade-up mx-auto mt-6 max-w-xl text-balance text-base leading-relaxed text-slate-400 sm:text-lg"
              style={{ ["--d" as string]: "750ms" }}
            >
              ThreadPath AI reroutes textile orders around machine failures in under a millisecond
              — then explains every decision in plain language.
            </p>

            <div
              className="fade-up mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center"
              style={{ ["--d" as string]: "900ms" }}
            >
              <Link
                href="/login"
                className="btn-sheen group inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 px-7 py-3.5 text-sm font-semibold text-white shadow-[0_10px_40px_-8px_rgba(249,115,22,0.7)] transition duration-300 hover:-translate-y-0.5 hover:bg-orange-400 hover:shadow-[0_16px_50px_-8px_rgba(249,115,22,0.85)]"
              >
                Launch the console
                <ArrowRight className="h-4 w-4 transition duration-300 group-hover:translate-x-1" />
              </Link>
              <a
                href="#how"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 px-6 py-3.5 text-sm font-semibold text-slate-200 transition duration-300 hover:border-white/30 hover:bg-white/[0.06]"
              >
                See how it works
              </a>
            </div>
          </div>

          {/* Product centerpiece */}
          <div className="fade-up mx-auto mt-14 max-w-6xl px-3 sm:mt-20 sm:px-6" style={{ ["--d" as string]: "1100ms" }}>
            <IncidentStage />
          </div>

          {/* Proof strip */}
          <div className="mx-auto mt-16 max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
            <dl className="grid grid-cols-2 gap-y-10 border-t border-white/10 pt-10 lg:grid-cols-4">
              {STATS.map((s, i) => (
                <div
                  key={s.label}
                  className={`px-2 sm:px-6 ${i > 0 ? "lg:border-l lg:border-white/10" : ""} ${
                    i % 2 === 1 ? "border-l border-white/10 lg:border-l" : ""
                  }`}
                >
                  <dd className="font-mono text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                    <CountUp to={s.to} decimals={s.decimals} prefix={s.prefix} />
                    {s.unit && <span className="ml-1 text-xl text-orange-400">{s.unit}</span>}
                  </dd>
                  <dt className="mt-2 max-w-[18ch] text-[13px] leading-snug text-slate-500">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>

          {/* Built-on marquee */}
          <div className="border-y border-white/[0.06] bg-white/[0.015] py-5">
            <div className="marquee-mask overflow-hidden">
              <div className="marquee-track items-center gap-12 font-mono text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
                {[...BUILT_ON, ...BUILT_ON].map((item, i) => (
                  <span key={`${item}-${i}`} className="inline-flex items-center gap-12 whitespace-nowrap">
                    {item}
                    <span className="h-1 w-1 rounded-full bg-orange-500/70" />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Manifesto */}
        <section className="py-24 sm:py-36">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-balance text-[28px] font-semibold leading-[1.15] tracking-[-0.035em] text-white sm:text-5xl lg:text-6xl">
              <ScrollWords
                text="Factories don't need another dashboard. They need a plan B, computed before the alarm stops ringing."
                highlight={["plan", "b"]}
              />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-24 border-t border-white/[0.06] py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal>
              <Eyebrow>How it works</Eyebrow>
              <h2 className="mt-5 max-w-2xl text-balance text-3xl font-bold tracking-[-0.035em] text-white sm:text-5xl">
                From a failing machine to a{" "}
                <span className="font-serif font-normal italic text-orange-400">new plan</span>, in three moves.
              </h2>
            </Reveal>

            <div className="mt-14 grid gap-5 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <Reveal key={s.title} delay={i * 120}>
                  <SpotlightCard className="group h-full overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-b from-white/[0.04] to-transparent p-7 transition duration-500 hover:-translate-y-1">
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-orange-400 transition duration-500 group-hover:rotate-6 group-hover:border-orange-500/40 group-hover:bg-orange-500/10">
                        <s.icon className="h-5 w-5" />
                      </span>
                      <span className="font-serif text-6xl italic leading-none text-white/10 transition duration-500 group-hover:text-orange-500/30">
                        {i + 1}
                      </span>
                    </div>
                    <h3 className="mt-8 text-xl font-semibold tracking-tight text-white">{s.title}</h3>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-slate-400">{s.body}</p>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Algorithms */}
        <section id="algorithms" className="scroll-mt-24 border-t border-white/[0.06] py-20 sm:py-28">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <Reveal>
              <Eyebrow>Algorithms</Eyebrow>
              <h2 className="mt-5 text-balance text-3xl font-bold tracking-[-0.035em] text-white sm:text-5xl">
                Four searches.{" "}
                <span className="font-serif font-normal italic text-orange-400">One honest benchmark.</span>
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-slate-400 sm:text-base">
                Every engine is written from scratch with{" "}
                <code className="font-mono text-slate-300">deque</code> and{" "}
                <code className="font-mono text-slate-300">heapq</code> — no graph libraries — and run on the same
                live graph, so you can see exactly why A* is the default.
              </p>
              <Link
                href="/dashboard"
                className="group mt-7 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-400 transition hover:text-orange-300"
              >
                Open the Algorithm Lab
                <ArrowUpRight className="h-4 w-4 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </Reveal>

            <Reveal delay={150}>
              <AlgoTable />
            </Reveal>
          </div>
        </section>

        {/* Agents */}
        <section id="agents" className="scroll-mt-24 border-t border-white/[0.06] py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <Eyebrow>AI agents</Eyebrow>
                <h2 className="mt-5 text-balance text-3xl font-bold tracking-[-0.035em] text-white sm:text-5xl">
                  Three agents.{" "}
                  <span className="font-serif font-normal italic text-orange-400">Zero guesswork.</span>
                </h2>
              </div>
              <p className="max-w-sm text-[15px] leading-relaxed text-slate-400">
                Each agent can only act through verified tools, so every answer traces back to real factory data.
              </p>
            </Reveal>

            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {AGENTS.map((ag, i) => (
                <Reveal key={ag.index} delay={i * 120}>
                  <SpotlightCard className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0A0D13] transition duration-500 hover:-translate-y-1.5">
                    <div className="relative h-44 overflow-hidden">
                      <Image
                        src={ag.image}
                        alt=""
                        fill
                        sizes="(min-width: 768px) 33vw, 100vw"
                        className="object-cover opacity-60 transition duration-[1200ms] ease-out group-hover:scale-110 group-hover:opacity-85"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0D13] via-[#0A0D13]/30 to-transparent" />
                      <span className="absolute left-5 top-5 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-200 backdrop-blur">
                        {ag.index}
                      </span>
                    </div>

                    <div className="relative z-10 flex flex-1 flex-col p-6 pt-2">
                      <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-orange-400">{ag.role}</div>
                      <h3 className="mt-2 flex items-center gap-2 text-xl font-semibold tracking-tight text-white">
                        <Bot className="h-5 w-5 text-slate-500 transition duration-500 group-hover:text-orange-400" />
                        {ag.title} agent
                      </h3>
                      <p className="mt-2.5 flex-1 text-[15px] leading-relaxed text-slate-400">{ag.desc}</p>
                      <div className="mt-5 flex flex-wrap gap-1.5">
                        {ag.tools.map((t) => (
                          <span
                            key={t}
                            className="rounded-md border border-emerald-400/15 bg-emerald-400/[0.06] px-2 py-1 font-mono text-[10px] text-emerald-300"
                          >
                            {t}()
                          </span>
                        ))}
                      </div>
                    </div>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-3 pb-20 sm:px-6 sm:pb-28">
          <Reveal>
            <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-[32px] border border-white/10 px-6 py-20 text-center sm:py-28">
              <Image
                src="/images/hero-textile-mill.jpg"
                alt=""
                fill
                sizes="1152px"
                className="parallax-media -z-20 object-cover opacity-25"
              />
              <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(7,9,13,0.5),#07090D)]" />
              <div aria-hidden="true" className="aurora -z-10 left-[10%] top-[-20%] h-[320px] w-[420px] bg-orange-600/40" />
              <div
                aria-hidden="true"
                className="aurora -z-10 bottom-[-30%] right-[8%] h-[300px] w-[380px] bg-emerald-500/20"
                style={{ animationDelay: "-8s" }}
              />

              <LogoMark className="mx-auto h-12 w-12 shadow-[0_0_60px_rgba(249,115,22,0.5)]" />
              <h2 className="mx-auto mt-7 max-w-2xl text-balance text-3xl font-bold tracking-[-0.04em] text-white sm:text-6xl">
                See a loom fail.{" "}
                <span className="text-shimmer font-serif font-normal italic">Watch the plan heal.</span>
              </h2>
              <p className="mx-auto mt-5 max-w-md text-base text-slate-300">
                Route live orders, break machines on demand, and ask the copilot what happened.
              </p>
              <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/login"
                  className="btn-sheen group inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-slate-950 transition duration-300 hover:-translate-y-0.5"
                >
                  Enter the console
                  <ArrowRight className="h-4 w-4 transition duration-300 group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition duration-300 hover:bg-white/10"
                >
                  Create operator account
                </Link>
              </div>
            </div>
          </Reveal>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/[0.06] py-10">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-2.5">
              <LogoMark className="h-6 w-6" />
              <Wordmark />
              <span className="ml-1 hidden text-slate-500 sm:inline">Textile routing &amp; recovery</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Built by Shuja Shamim · Syed Muhammad Huzaifa · Aseem Raheem · Abdullah Qureshi
            </p>
          </div>
        </footer>
      </div>
    </LandingMotionShell>
  );
}
