"use client";

import { useSyncExternalStore } from "react";
import { Check, Lock, ShieldCheck, Smartphone } from "lucide-react";

function getUnixEpochSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function subscribeToSecond(onStoreChange: () => void): () => void {
  const id = setInterval(onStoreChange, 1000);
  return () => clearInterval(id);
}

function formatDisplayDigits(timeStep: number): string {
  const mixed = ((timeStep * 2654435761) >>> 0) % 1_000_000;
  return String(mixed).padStart(6, "0");
}

export function HeroVisual() {
  const epoch = useSyncExternalStore(
    subscribeToSecond,
    getUnixEpochSeconds,
    () => 1765190010
  );

  const timeStep = Math.floor(epoch / 30);
  const secondsLeft = 30 - (epoch % 30);
  const code = formatDisplayDigits(timeStep);
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - secondsLeft / 30);

  return (
    <div className="relative mx-auto flex items-center justify-center py-6 sm:py-8 overflow-hidden sm:overflow-visible select-none">
      {/* Ambient emerald/white aura */}
      <div className="pointer-events-none absolute h-64 w-64 sm:h-72 sm:w-72 rounded-full bg-emerald-500/15 blur-[90px]" />

      {/* Concentric orbital rings sized safely for mobile + desktop */}
      <div className="pointer-events-none absolute h-[290px] w-[290px] sm:h-[380px] sm:w-[380px] rounded-full border border-zinc-800/70" />
      <div className="pointer-events-none absolute h-[230px] w-[230px] sm:h-[300px] sm:w-[300px] rounded-full border border-dashed border-zinc-800/80" />

      {/* Floating top-left badge */}
      <div className="hidden sm:flex absolute left-0 lg:-left-2 top-10 z-20 items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/90 backdrop-blur-md px-3.5 py-2 shadow-xl shadow-black/50">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
          <Check className="h-3 w-3" />
        </span>
        <span className="text-xs font-medium text-zinc-200">
          Password Verified
        </span>
      </div>

      {/* Floating bottom-right badge */}
      <div className="hidden sm:flex absolute right-0 lg:-right-2 bottom-12 z-20 items-center gap-2 rounded-full border border-emerald-500/30 bg-zinc-950/90 backdrop-blur-md px-3.5 py-2 shadow-xl shadow-black/50">
        <ShieldCheck className="h-4 w-4 text-emerald-400" />
        <span className="text-xs font-medium text-emerald-200">
          Access Protected
        </span>
      </div>

      {/* Sleek Glass Authenticator Phone Mockup */}
      <div className="relative z-10 w-[244px] sm:w-[266px] rounded-[2.1rem] border border-zinc-700/80 bg-gradient-to-b from-zinc-900/95 to-[#09090c] p-3 shadow-[0_30px_80px_rgba(0,0,0,0.85)] ring-1 ring-inset ring-white/10">
        <div className="mx-auto mb-3 h-1.5 w-14 rounded-full bg-zinc-800" />

        <div className="rounded-[1.55rem] border border-zinc-800/90 bg-[#0b0b0f] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <Smartphone className="h-3.5 w-3.5" />
              </span>
              <span className="text-[11px] font-medium text-zinc-300">
                Authenticator
              </span>
            </div>
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>

          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] text-zinc-500 truncate">
                  University Portal
                </p>
                <p className="text-xs font-medium text-zinc-200 truncate">
                  aseem_raheem
                </p>
              </div>

              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
                <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    className="text-zinc-800"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className={`transition-all duration-500 ${
                      secondsLeft <= 5 ? "text-amber-400" : "text-emerald-400"
                    }`}
                  />
                </svg>
                <span className="absolute font-mono text-[10px] font-semibold text-zinc-300">
                  {secondsLeft}
                </span>
              </div>
            </div>

            <div className="pt-1 border-t border-zinc-900">
              <span className="font-mono text-2xl font-semibold tracking-[0.16em] text-white">
                {code.slice(0, 3)} {code.slice(3)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 py-2 text-[11px] font-medium text-emerald-300">
            <Lock className="h-3 w-3" />
            <span>Two-Step Active</span>
          </div>
        </div>
      </div>
    </div>
  );
}
