"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { OtpInput } from "@/components/OtpInput";

interface SetupPayload {
  username: string;
  issuer: string;
  qrDataUrl: string;
  manualKey: string;
}

function formatBase32Groups(key: string): string {
  return key.replace(/(.{4})/g, "$1 ").trim();
}

export function Setup2faClient() {
  const router = useRouter();
  const [setupData, setSetupData] = useState<SetupPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSetup() {
      try {
        const res = await fetch("/api/auth/setup-2fa", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;

        if (!res.ok) {
          setLoadError(data.error ?? "Unable to load 2FA setup.");
          return;
        }
        setSetupData(data);
      } catch {
        if (active) setLoadError("Network error while loading QR code.");
      }
    }
    loadSetup();
    return () => {
      active = false;
    };
  }, []);

  async function handleCopyKey() {
    if (!setupData) return;
    await navigator.clipboard.writeText(setupData.manualKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (code.length !== 6) {
      setError("Please enter all 6 digits from your authenticator app.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/setup-2fa", {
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

      router.push(data.nextStep ?? "/login?setup=complete");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel() {
    await fetch("/api/auth/cancel-pending", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (loadError) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{loadError}</span>
        </div>
        <button
          type="button"
          onClick={handleCancel}
          className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
        >
          Back to Sign In
        </button>
      </div>
    );
  }

  if (!setupData) {
    return (
      <div className="flex flex-col items-center justify-center py-10 gap-3 text-zinc-400">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
        <p className="text-xs">Generating QR code...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* QR Viewfinder Frame */}
      <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/85 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-zinc-300 font-medium">
            Google / Microsoft Authenticator
          </span>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300 truncate">
            {setupData.username}
          </span>
        </div>

        <div className="flex justify-center py-1">
          <div className="relative p-2.5">
            <span className="pointer-events-none absolute top-0 left-0 h-4 w-4 rounded-tl-lg border-t-2 border-l-2 border-emerald-400" />
            <span className="pointer-events-none absolute top-0 right-0 h-4 w-4 rounded-tr-lg border-t-2 border-r-2 border-emerald-400" />
            <span className="pointer-events-none absolute bottom-0 left-0 h-4 w-4 rounded-bl-lg border-b-2 border-l-2 border-emerald-400" />
            <span className="pointer-events-none absolute bottom-0 right-0 h-4 w-4 rounded-br-lg border-b-2 border-r-2 border-emerald-400" />

            <div className="rounded-xl bg-white p-2.5 shadow-[0_0_30px_rgba(52,211,153,0.12)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={setupData.qrDataUrl}
                alt={`TOTP QR code for ${setupData.username}`}
                width={160}
                height={160}
                className="h-38 w-38 sm:h-40 sm:w-40"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2">
          <code className="font-mono text-[11px] text-zinc-300 break-all select-all">
            {formatBase32Groups(setupData.manualKey)}
          </code>
          <button
            type="button"
            onClick={handleCopyKey}
            className="inline-flex items-center gap-1 shrink-0 rounded-md border border-zinc-700/80 bg-zinc-950 px-2 py-1 text-[11px] font-medium text-zinc-300 hover:text-white cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                <span className="text-emerald-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Confirmation OTP Form */}
      <form onSubmit={handleVerify} className="space-y-3.5">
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
            Enter 6-digit code to activate 2FA
          </label>
          <OtpInput
            value={code}
            onChange={setCode}
            disabled={submitting}
            idPrefix="setup-otp"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || code.length !== 6}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-white transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Activating...</span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              <span>Verify &amp; Activate 2FA</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleCancel}
          className="w-full text-center text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
        >
          Cancel setup
        </button>
      </form>
    </div>
  );
}
