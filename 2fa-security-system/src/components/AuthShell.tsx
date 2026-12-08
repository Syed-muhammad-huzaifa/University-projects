import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";

interface AuthShellProps {
  titleLeading: string;
  titleAccent: string;
  subtitle: string;
  activeStep: 1 | 2 | 3;
  children: React.ReactNode;
}

const STEPS = [
  { step: 1, label: "Account" },
  { step: 2, label: "2FA Verify" },
  { step: 3, label: "Access" },
] as const;

export function AuthShell({
  titleLeading,
  titleAccent,
  subtitle,
  activeStep,
  children,
}: AuthShellProps) {
  return (
    <div className="relative min-h-screen bg-[#070709] text-zinc-50 flex flex-col justify-between overflow-x-hidden">
      {/* Atmospheric dot grid & soft emerald spotlight */}
      <div className="pointer-events-none fixed inset-0 dot-surface [mask-image:radial-gradient(ellipse_75%_55%_at_50%_0%,#000_45%,transparent_100%)]" />
      <div className="pointer-events-none fixed -top-36 left-1/2 -translate-x-1/2 h-80 w-[620px] rounded-full bg-emerald-500/[0.075] blur-[120px]" />

      {/* Sticky Glass Header */}
      <header className="relative z-20 w-full border-b border-zinc-800/70 bg-[#070709]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-sm font-semibold text-zinc-100 hover:text-white transition-colors"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-700/80 text-zinc-100">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <span className="tracking-tight">InfoSecLab 2FA</span>
          </Link>

          <Link
            href="/"
            className="text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </header>

      {/* Centered Glass Auth Console */}
      <main className="relative z-10 w-full max-w-[440px] mx-auto px-4 py-6">
        <div className="relative rounded-2xl border border-zinc-800/90 bg-[#0d0d10]/95 backdrop-blur-xl shadow-[0_28px_75px_rgba(0,0,0,0.75)] ring-1 ring-inset ring-white/[0.05] overflow-hidden">
          {/* Subtle top emerald hairline accent */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />

          {/* Integrated Step Bar */}
          <div className="flex items-center justify-between gap-2 px-5 sm:px-6 py-3 bg-zinc-950/75 border-b border-zinc-800/80">
            {STEPS.map((item, idx) => {
              const isComplete = item.step < activeStep;
              const isCurrent = item.step === activeStep;
              return (
                <div
                  key={item.step}
                  className="flex items-center flex-1 last:flex-none"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-mono font-semibold transition-colors ${
                        isComplete
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                          : isCurrent
                          ? "bg-zinc-100 text-zinc-950 shadow-sm"
                          : "bg-zinc-900 text-zinc-500 border border-zinc-800"
                      }`}
                    >
                      {isComplete ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        item.step
                      )}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        isCurrent
                          ? "text-zinc-100"
                          : isComplete
                          ? "text-emerald-300"
                          : "text-zinc-500"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`h-px flex-1 mx-2 ${
                        isComplete ? "bg-emerald-500/40" : "bg-zinc-800"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-5 sm:p-6">
            <div className="mb-5">
              <h1 className="text-2xl font-semibold tracking-[-0.025em] text-zinc-50 leading-tight">
                {titleLeading}{" "}
                <span className="font-serif italic font-normal text-[1.12em] text-emerald-300">
                  {titleAccent}
                </span>
              </h1>
              <p className="mt-1 text-xs sm:text-[13px] text-zinc-400 leading-snug">
                {subtitle}
              </p>
            </div>
            {children}
          </div>
        </div>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 pb-4 text-center text-[11px] text-zinc-500">
        Information Security Lab &bull; Two-Factor Authentication
      </footer>
    </div>
  );
}
