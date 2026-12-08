"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Check,
  Copy,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import type { AuthLogRecord } from "@/lib/db";

interface DashboardClientProps {
  user: {
    id: number;
    username: string;
    passwordHash: string;
    totpVerified: boolean;
    createdAt: string;
    lastLoginAt: string | null;
  };
  logs: AuthLogRecord[];
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function badgeStyle(eventType: string): string {
  if (eventType.includes("FAILED") || eventType.includes("BLOCKED")) {
    return "border-rose-500/35 bg-rose-500/10 text-rose-300";
  }
  if (eventType.includes("SUCCESS")) {
    return "border-emerald-500/35 bg-emerald-500/10 text-emerald-300";
  }
  return "border-zinc-700 bg-zinc-800/80 text-zinc-300";
}

function maskHash(hash: string): string {
  if (hash.length <= 24) return hash;
  return `${hash.slice(0, 14)}••••••••••••••••••••••${hash.slice(-8)}`;
}

export function DashboardClient({ user, logs }: DashboardClientProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [revealHash, setRevealHash] = useState(true);
  const [copiedHash, setCopiedHash] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login?loggedOut=1");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  async function handleCopyHash() {
    await navigator.clipboard.writeText(user.passwordHash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  }

  const initials = user.username.slice(0, 2).toUpperCase();

  return (
    <div className="relative min-h-screen bg-[#070709] text-zinc-50 overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 dot-surface [mask-image:radial-gradient(ellipse_75%_55%_at_50%_0%,#000_45%,transparent_100%)]" />
      <div className="pointer-events-none fixed -top-36 left-1/2 -translate-x-1/2 h-80 w-[720px] rounded-full bg-emerald-500/[0.07] blur-[130px]" />

      {/* Sticky Glass Header matching landing page */}
      <header className="sticky top-0 z-30 w-full border-b border-zinc-800/70 bg-[#070709]/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-sm font-semibold text-zinc-100 hover:text-white transition-colors min-w-0"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-700/80 text-zinc-100">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span className="tracking-tight truncate">InfoSecLab 2FA</span>
            </Link>

            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              2FA Verified
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-400">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 border border-zinc-700 font-mono text-[10px] font-semibold text-zinc-200">
                {initials}
              </span>
              <span className="font-mono text-zinc-200">{user.username}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200 transition-colors cursor-pointer disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 sm:space-y-10">
        {/* Editorial Greeting Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Protected Session
            </span>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-zinc-50">
              Welcome back,{" "}
              <span className="font-serif italic font-normal text-[1.12em] text-emerald-300">
                {user.username}.
              </span>
            </h1>
          </div>

          <p className="font-mono text-xs text-zinc-400">
            Last verified login: {formatDate(user.lastLoginAt)}
          </p>
        </div>

        {/* Hairline Architectural Factor Strip */}
        <section className="border-y border-zinc-800/80 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-800/80">
          <div className="py-5 sm:px-6 first:sm:pl-0 last:sm:pr-0 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-mono text-[11px] text-zinc-500">
                01 / FACTOR 1
              </span>
              <KeyRound className="h-4 w-4 text-zinc-400" />
            </div>
            <p className="text-sm font-semibold text-zinc-100">
              Salted Bcrypt Digest
            </p>
            <p className="text-xs text-zinc-400">
              Password verified against 12-round salted hash.
            </p>
          </div>

          <div className="py-5 sm:px-6 first:sm:pl-0 last:sm:pr-0 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-mono text-[11px] text-emerald-400">
                02 / FACTOR 2
              </span>
              <Smartphone className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="text-sm font-semibold text-zinc-100">
              Authenticator Active
            </p>
            <p className="text-xs text-zinc-400">
              6-digit 30-second one-time pass with replay guard.
            </p>
          </div>

          <div className="py-5 sm:px-6 first:sm:pl-0 last:sm:pr-0 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-mono text-[11px] text-zinc-500">
                03 / ACCESS
              </span>
              <Lock className="h-4 w-4 text-zinc-400" />
            </div>
            <p className="text-sm font-semibold text-zinc-100">
              Two-Stage Session
            </p>
            <p className="text-xs text-zinc-400">
              Dashboard remains locked until both steps succeed.
            </p>
          </div>
        </section>

        {/* Stored Account Record */}
        <section className="relative rounded-2xl border border-zinc-800/90 bg-[#0d0d10]/95 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.65)] ring-1 ring-inset ring-white/[0.04] overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent" />

          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 text-emerald-400">
                  <Database className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">
                    Stored User Record
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Passwords are stored exclusively as salted bcrypt hashes
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRevealHash((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:border-zinc-700 cursor-pointer"
                >
                  {revealHash ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Mask</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>Reveal</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCopyHash}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:border-zinc-700 cursor-pointer"
                >
                  {copiedHash ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Hash</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-zinc-800/90 bg-zinc-950">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800/90 text-zinc-400 bg-zinc-900/40">
                    <th className="py-2.5 px-4 font-medium">ID</th>
                    <th className="py-2.5 px-4 font-medium">Username</th>
                    <th className="py-2.5 px-4 font-medium">
                      Password Hash (bcrypt)
                    </th>
                    <th className="py-2.5 px-4 font-medium">2FA Secret</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-3.5 px-4 font-mono text-zinc-400">
                      #{user.id}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-medium text-zinc-100">
                      {user.username}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-emerald-300/90 break-all max-w-sm">
                      {revealHash
                        ? user.passwordHash
                        : maskHash(user.passwordHash)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                      [PROTECTED]
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          user.totpVerified
                            ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                            : "border-amber-500/35 bg-amber-500/10 text-amber-300"
                        }`}
                      >
                        {user.totpVerified ? "Enabled" : "Pending"}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Authentication Activity Log */}
        <section className="rounded-2xl border border-zinc-800/90 bg-[#0d0d10]/95 backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-[0_20px_60px_rgba(0,0,0,0.65)] ring-1 ring-inset ring-white/[0.04]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300">
              <Activity className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                Authentication Activity Log
              </h2>
              <p className="text-xs text-zinc-500">
                Recent sign-ins, verifications, and blocked attempts
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-zinc-800/90 bg-zinc-950">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800/90 text-zinc-400 bg-zinc-900/40">
                  <th className="py-2.5 px-4 font-medium">Event</th>
                  <th className="py-2.5 px-4 font-medium">Details</th>
                  <th className="py-2.5 px-4 font-medium whitespace-nowrap">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-900/40">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-md border px-2 py-0.5 font-mono text-[11px] ${badgeStyle(
                          log.event_type
                        )}`}
                      >
                        {log.event_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-zinc-300">{log.details}</td>
                    <td className="py-3 px-4 text-zinc-500 whitespace-nowrap font-mono">
                      {formatDate(log.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
