import {
  Check,
  KeyRound,
  Lock,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";

export function QrPairingVisual() {
  return (
    <div className="relative flex items-center justify-center py-6 sm:py-8 select-none">
      <div className="pointer-events-none absolute h-56 w-56 sm:h-64 sm:w-64 rounded-full bg-emerald-500/12 blur-[85px]" />

      <div className="relative flex items-center justify-center gap-3 sm:gap-7 max-w-full">
        {/* Stylized Geometric QR Matrix with Live Laser Scan Sweep */}
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950/95 p-3.5 sm:p-4 shadow-2xl shadow-black/70 ring-1 ring-inset ring-white/[0.04] shrink-0">
          <span className="pointer-events-none absolute top-1.5 left-1.5 h-3 w-3 sm:h-3.5 sm:w-3.5 rounded-tl-md border-t-2 border-l-2 border-emerald-400" />
          <span className="pointer-events-none absolute top-1.5 right-1.5 h-3 w-3 sm:h-3.5 sm:w-3.5 rounded-tr-md border-t-2 border-r-2 border-emerald-400" />
          <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 sm:h-3.5 sm:w-3.5 rounded-bl-md border-b-2 border-l-2 border-emerald-400" />
          <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 sm:h-3.5 sm:w-3.5 rounded-br-md border-b-2 border-r-2 border-emerald-400" />

          {/* Sweeping emerald scan beam */}
          <div className="pointer-events-none absolute inset-x-2 top-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_rgba(52,211,153,0.9)] animate-scan-sweep" />

          <svg
            viewBox="0 0 88 88"
            className="h-20 w-20 sm:h-28 sm:w-28 text-zinc-100"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M4 4h26v26H4V4zm5 5v16h16V9H9z" />
            <rect
              x="13"
              y="13"
              width="8"
              height="8"
              rx="1.5"
              className="text-emerald-400"
            />
            <path d="M58 4h26v26H58V4zm5 5v16h16V9H63z" />
            <rect x="67" y="13" width="8" height="8" rx="1.5" />
            <path d="M4 58h26v26H4V58zm5 5v16h16V63H9z" />
            <rect x="13" y="67" width="8" height="8" rx="1.5" />
            <rect x="38" y="6" width="6" height="6" rx="1" className="text-zinc-400" />
            <rect x="46" y="14" width="6" height="6" rx="1" />
            <rect x="38" y="22" width="6" height="6" rx="1" className="text-emerald-400" />
            <rect x="6" y="38" width="6" height="6" rx="1" />
            <rect x="18" y="42" width="6" height="6" rx="1" className="text-zinc-400" />
            <rect x="30" y="38" width="8" height="8" rx="1.5" className="text-emerald-400" />
            <rect x="44" y="36" width="6" height="6" rx="1" />
            <rect x="56" y="40" width="6" height="6" rx="1" className="text-zinc-400" />
            <rect x="70" y="38" width="8" height="6" rx="1" />
            <rect x="38" y="52" width="6" height="6" rx="1" />
            <rect x="50" y="54" width="8" height="8" rx="1.5" className="text-emerald-400" />
            <rect x="66" y="56" width="6" height="6" rx="1" />
            <rect x="42" y="68" width="6" height="6" rx="1" className="text-zinc-400" />
            <rect x="58" y="70" width="8" height="8" rx="1.5" />
            <rect x="74" y="72" width="6" height="6" rx="1" className="text-emerald-400" />
          </svg>
        </div>

        {/* Signal Link Beam */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <span className="hidden sm:inline-block h-1.5 w-1.5 rounded-full bg-emerald-400/50 animate-pulse" />
          <span className="h-px w-4 sm:w-10 border-t border-dashed border-emerald-400/60" />
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 shadow-[0_0_20px_rgba(52,211,153,0.2)]">
            <Check className="h-3.5 w-3.5" />
          </span>
          <span className="h-px w-4 sm:w-10 border-t border-dashed border-emerald-400/60" />
          <span className="hidden sm:inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
        </div>

        {/* Paired Device Badge */}
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/95 px-4 py-5 shadow-2xl shadow-black/70 ring-1 ring-inset ring-white/[0.04] shrink-0">
          <span className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
            <Smartphone className="h-5 w-5" />
          </span>
          <span className="text-xs font-medium text-zinc-200">Paired</span>
          <span className="font-mono text-[10px] text-emerald-400">
            Every 30s
          </span>
        </div>
      </div>
    </div>
  );
}

export function DualBarrierVisual() {
  return (
    <div className="relative flex items-center justify-center py-6 sm:py-8 select-none">
      <div className="pointer-events-none absolute h-60 w-72 rounded-full bg-emerald-500/[0.07] blur-[95px]" />

      <div className="relative flex flex-col items-center gap-3 w-full max-w-sm">
        {/* Interlocking Rings SVG Crest */}
        <svg
          viewBox="0 0 180 56"
          className="h-12 w-40 mb-1"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="72"
            cy="28"
            r="20"
            stroke="rgba(161,161,170,0.45)"
            strokeWidth="1.5"
          />
          <circle
            cx="108"
            cy="28"
            r="20"
            stroke="rgba(52,211,153,0.65)"
            strokeWidth="1.5"
          />
          <circle cx="90" cy="28" r="4" fill="#34d399" />
        </svg>

        {/* Layer 1 */}
        <div className="w-full flex items-center justify-between rounded-full border border-zinc-800 bg-zinc-950/90 px-4 py-3 shadow-lg shadow-black/40">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 border border-zinc-700 text-zinc-200">
              <KeyRound className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-zinc-100 truncate">
                Something you know
              </p>
              <p className="text-[11px] text-zinc-500 truncate">
                Account password
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-zinc-900 border border-zinc-800 px-2.5 py-0.5 text-[10px] font-mono text-zinc-300">
            Step 1
          </span>
        </div>

        <div className="h-4 w-px bg-gradient-to-b from-zinc-700 to-emerald-500/60" />

        {/* Layer 2 */}
        <div className="w-full flex items-center justify-between rounded-full border border-emerald-500/30 bg-emerald-950/15 px-4 py-3 shadow-lg shadow-black/40">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
              <Smartphone className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-zinc-100 truncate">
                Something you have
              </p>
              <p className="text-[11px] text-zinc-400 truncate">
                Live 6-digit authenticator code
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 text-[10px] font-mono text-emerald-300">
            Step 2
          </span>
        </div>

        <div className="h-4 w-px bg-gradient-to-b from-emerald-500/60 to-zinc-200/70" />

        {/* Vault Unlocked */}
        <div className="inline-flex items-center gap-2.5 rounded-full border border-zinc-700 bg-zinc-100 px-5 py-2.5 text-xs font-semibold text-zinc-950 shadow-xl shadow-white/10">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>Account Unlocked</span>
          <Lock className="h-3.5 w-3.5 text-zinc-500" />
        </div>
      </div>
    </div>
  );
}

export function ThreatRadarVisual() {
  const blockedAttempts = [
    { label: "Wrong Password", status: "Blocked" },
    { label: "Expired 6-Digit Code", status: "Rejected" },
    { label: "Reused One-Time Code", status: "Stopped" },
  ];

  return (
    <div className="relative flex items-center justify-center py-6 sm:py-8 select-none">
      <div className="pointer-events-none absolute h-64 w-64 rounded-full bg-emerald-500/[0.08] blur-[95px]" />

      <div className="relative flex flex-col items-center gap-5 w-full max-w-sm">
        {/* Live Rotating Sonar Radar + Shield Core */}
        <div className="relative flex items-center justify-center h-36 w-36">
          <span className="absolute inset-0 rounded-full border border-zinc-800/90" />
          <span className="absolute inset-3.5 rounded-full border border-dashed border-zinc-800" />
          <span className="absolute inset-7 rounded-full border border-emerald-500/25" />

          {/* Rotating conic sweep */}
          <span
            className="pointer-events-none absolute inset-0 rounded-full animate-radar-spin opacity-60"
            style={{
              background:
                "conic-gradient(from 0deg, rgba(52,211,153,0.28) 0deg, rgba(52,211,153,0) 75deg, transparent 360deg)",
            }}
          />

          <span className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/45 bg-zinc-950/95 text-emerald-300 shadow-[0_0_25px_rgba(52,211,153,0.22)]">
            <ShieldCheck className="h-7 w-7" />
          </span>
        </div>

        {/* Blocked Threat Pills */}
        <div className="w-full space-y-2.5">
          {blockedAttempts.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between rounded-full border border-zinc-800/90 bg-zinc-950/90 px-4 py-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
                  <X className="h-3 w-3" />
                </span>
                <span className="text-xs text-zinc-200 truncate">
                  {item.label}
                </span>
              </div>
              <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-rose-300">
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
