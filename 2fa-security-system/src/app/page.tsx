import Link from "next/link";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { HeroVisual } from "@/components/HeroVisual";
import {
  DualBarrierVisual,
  QrPairingVisual,
  ThreatRadarVisual,
} from "@/components/LandingVisuals";
import { getVerifiedSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const JOURNEY_STEPS = [
  {
    num: "01",
    title: "Create Account",
    desc: "Pick your username and a strong password to begin.",
  },
  {
    num: "02",
    title: "Scan QR Code",
    desc: "Link your phone using Google or Microsoft Authenticator.",
  },
  {
    num: "03",
    title: "Verify 6-Digit Code",
    desc: "Confirm your live 30-second pass on every sign-in.",
  },
  {
    num: "04",
    title: "Protected Access",
    desc: "Open your dashboard only after both factors succeed.",
  },
] as const;

export default async function HomePage() {
  const session = await getVerifiedSessionUser();

  return (
    <div className="relative min-h-screen bg-[#070709] text-zinc-50 flex flex-col justify-between overflow-x-hidden">
      {/* Subtle atmospheric background */}
      <div className="pointer-events-none fixed inset-0 dot-surface [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,#000_45%,transparent_100%)]" />
      <div className="pointer-events-none fixed -top-40 left-1/2 -translate-x-1/2 h-96 w-[760px] rounded-full bg-emerald-500/[0.06] blur-[140px]" />

      {/* Minimal Sticky Header */}
      <header className="sticky top-0 z-30 w-full border-b border-zinc-800/70 bg-[#070709]/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-700/80 text-zinc-100">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-zinc-100 truncate">
              InfoSecLab 2FA
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs text-zinc-400">
            <a
              href="#how-it-works"
              className="hover:text-zinc-100 transition-colors"
            >
              Setup
            </a>
            <a
              href="#protection"
              className="hover:text-zinc-100 transition-colors"
            >
              Two-Step Login
            </a>
            <a
              href="#defense"
              className="hover:text-zinc-100 transition-colors"
            >
              Defense
            </a>
            <a
              href="#journey"
              className="hover:text-zinc-100 transition-colors"
            >
              Flow
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {session ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white transition-colors"
              >
                <span>Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-2.5 sm:px-3.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg bg-zinc-100 px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white transition-colors"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6">
        {/* Section 1: Editorial Hero + Live Phone Visual */}
        <section className="py-10 sm:py-16 lg:py-20 grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-5 sm:space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>Two-Factor Authentication</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-semibold tracking-[-0.035em] text-zinc-50 leading-[1.04]">
              Two-step protection{" "}
              <span className="block">
                built for{" "}
                <span className="font-serif italic font-normal text-[1.14em] text-emerald-300 tracking-[-0.01em]">
                  real security.
                </span>
              </span>
            </h1>

            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-lg">
              Passwords alone are vulnerable. Pair your account with instant
              6-digit verification codes from Google or Microsoft Authenticator
              and stop unauthorized logins before they happen.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {session ? (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-white transition-colors"
                >
                  <span>Open Dashboard ({session.username})</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-white transition-colors shadow-sm"
                  >
                    <span>Create Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/50 px-5 py-3 text-sm font-medium text-zinc-200 hover:border-zinc-700 hover:bg-zinc-900 transition-colors"
                  >
                    <span>Sign In</span>
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroVisual />
          </div>
        </section>

        {/* Section 2: QR Pairing Visual */}
        <section
          id="how-it-works"
          className="border-t border-zinc-800/70 py-14 sm:py-20 grid gap-10 lg:grid-cols-12 items-center"
        >
          <div className="lg:col-span-6 order-2 lg:order-1">
            <QrPairingVisual />
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 space-y-4 max-w-lg">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400">
              01 / Instant Setup
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-zinc-50 leading-tight">
              Scan once.{" "}
              <span className="font-serif italic font-normal text-[1.12em] text-zinc-300">
                Protected forever.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              Register in seconds, scan your personal QR code with any
              authenticator app, and confirm one 6-digit pass. Every 30 seconds,
              your device generates a fresh code offline.
            </p>
            <ul className="space-y-2 pt-1 text-xs sm:text-sm text-zinc-300">
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Works with Google &amp; Microsoft Authenticator</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>No phone signal or SMS waiting required</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Section 3: Two-Factor Barrier Visual */}
        <section
          id="protection"
          className="border-t border-zinc-800/70 py-14 sm:py-20 grid gap-10 lg:grid-cols-12 items-center"
        >
          <div className="lg:col-span-6 space-y-4 max-w-lg">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400">
              02 / Dual Verification
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-zinc-50 leading-tight">
              One stolen password{" "}
              <span className="font-serif italic font-normal text-[1.12em] text-zinc-300">
                isn&apos;t enough.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              Even if someone guesses or leaks your password, they cannot enter
              your account. Every login requires both what you know and the
              live code only your phone holds.
            </p>
            <ul className="space-y-2 pt-1 text-xs sm:text-sm text-zinc-300">
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Two separate checks before access is granted</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Full activity log visible inside your dashboard</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-6">
            <DualBarrierVisual />
          </div>
        </section>

        {/* Section 4: Threat Radar Visual */}
        <section
          id="defense"
          className="border-t border-zinc-800/70 py-14 sm:py-20 grid gap-10 lg:grid-cols-12 items-center"
        >
          <div className="lg:col-span-6 order-2 lg:order-1">
            <ThreatRadarVisual />
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 space-y-4 max-w-lg">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400">
              03 / Active Defense
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-zinc-50 leading-tight">
              Built to stop{" "}
              <span className="font-serif italic font-normal text-[1.12em] text-zinc-300">
                guesswork cold.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              Every verification attempt is checked for expiration, code reuse,
              and repeated failures. Expired passes and intercepted one-time
              codes are rejected automatically.
            </p>
            <ul className="space-y-2 pt-1 text-xs sm:text-sm text-zinc-300">
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Each 6-digit code works only once</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Repeated failed attempts lock automatically</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Section 5: Clean Hairline Horizontal Journey Strip */}
        <section
          id="journey"
          className="border-t border-zinc-800/70 py-14 sm:py-20 space-y-8"
        >
          <div className="max-w-xl space-y-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400">
              04 / How It Flows
            </span>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.03em] text-zinc-50">
              From sign-up to{" "}
              <span className="font-serif italic font-normal text-[1.12em] text-zinc-300">
                verified access.
              </span>
            </h2>
          </div>

          <div className="border-y border-zinc-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-800/80">
            {JOURNEY_STEPS.map((item) => (
              <div
                key={item.num}
                className="py-6 sm:px-6 first:sm:pl-0 last:sm:pr-0 space-y-2"
              >
                <span className="font-mono text-xs text-emerald-400">
                  {item.num}
                </span>
                <h3 className="text-sm font-semibold text-zinc-100">
                  {item.title}
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 6: Open Closing CTA */}
        <section className="relative border-t border-zinc-800/70 py-16 sm:py-24 text-center space-y-5">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto h-44 w-80 sm:w-96 rounded-full bg-emerald-500/10 blur-[110px]" />
          <h2 className="relative text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-white">
            Lock down your account{" "}
            <span className="font-serif italic font-normal text-[1.12em] text-emerald-300">
              in seconds.
            </span>
          </h2>
          <p className="relative text-sm sm:text-base text-zinc-400 max-w-md mx-auto">
            Create an account, pair your authenticator app, and experience
            two-factor protection firsthand.
          </p>
          <div className="relative flex flex-wrap items-center justify-center gap-3 pt-2">
            {session ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-6 py-3 text-sm font-semibold text-zinc-950 hover:bg-white transition-colors"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-6 py-3 text-sm font-semibold text-zinc-950 hover:bg-white transition-colors"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/50 px-6 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-900 transition-colors"
                >
                  <span>Sign In</span>
                </Link>
              </>
            )}
          </div>
        </section>
      </main>

      {/* Minimal Responsive Footer */}
      <footer className="relative z-10 w-full border-t border-zinc-900/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-[11px] text-zinc-500">
          <span>
            Aseem Raheem &bull; Shuja Shamim &bull; Syed Muhammad Huzaifa &bull;
            Abdullah Qureshi
          </span>
          <span>Information Security Lab</span>
        </div>
      </footer>
    </div>
  );
}
