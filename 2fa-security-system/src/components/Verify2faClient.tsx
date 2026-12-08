"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { OtpInput } from "@/components/OtpInput";

interface Verify2faClientProps {
  username: string;
}

function secondsRemainingInPeriod(): number {
  return 30 - (Math.floor(Date.now() / 1000) % 30);
}

function subscribeToSecond(onStoreChange: () => void): () => void {
  const timer = setInterval(onStoreChange, 1000);
  return () => clearInterval(timer);
}

export function Verify2faClient({ username }: Verify2faClientProps) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const secondsLeft = useSyncExternalStore(
    subscribeToSecond,
    secondsRemainingInPeriod,
    () => 30
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (code.length !== 6) {
      setError("Enter all 6 digits from your authenticator app.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Verification failed.");
        if (res.status === 429) {
          setTimeout(() => {
            router.push("/login");
            router.refresh();
          }, 1800);
        }
        return;
      }

      router.push(data.nextStep ?? "/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSwitchAccount() {
    await fetch("/api/auth/cancel-pending", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const radius = 13;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - secondsLeft / 30);
  const isExpiring = secondsLeft <= 5;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="text-xs text-zinc-300 truncate">
            Password OK for{" "}
            <strong className="font-mono text-white">{username}</strong>
          </span>
        </div>

        <div
          className="relative flex h-8 w-8 shrink-0 items-center justify-center"
          title="Seconds remaining in 30s TOTP window"
        >
          <svg className="h-8 w-8 -rotate-90" viewBox="0 0 32 32">
            <circle
              cx="16"
              cy="16"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="text-zinc-800"
            />
            <circle
              cx="16"
              cy="16"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className={`transition-all duration-500 ${
                isExpiring ? "text-amber-400" : "text-emerald-400"
              }`}
            />
          </svg>
          <span
            className={`absolute font-mono text-[10px] font-semibold ${
              isExpiring ? "text-amber-300" : "text-zinc-200"
            }`}
          >
            {secondsLeft}
          </span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-2">
        <label className="block text-xs font-medium text-zinc-300">
          6-Digit Authenticator Code
        </label>
        <OtpInput
          value={code}
          onChange={setCode}
          disabled={loading}
          idPrefix="verify-otp"
        />
      </div>

      <button
        type="submit"
        disabled={loading || code.length !== 6}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-white transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Verifying...</span>
          </>
        ) : (
          <>
            <ShieldCheck className="h-4 w-4" />
            <span>Verify &amp; Open Dashboard</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={handleSwitchAccount}
        className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to sign in</span>
      </button>
    </form>
  );
}
