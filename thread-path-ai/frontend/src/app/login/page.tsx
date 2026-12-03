"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Factory, KeyRound, ShieldCheck, Sparkles } from "lucide-react";
import { threadPathApi } from "@/lib/api";
import { saveSession } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("supervisor@threadpath.ai");
  const [password, setPassword] = useState("ThreadPath@2026");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await threadPathApi.login({ email, password });
      saveSession({ token: res.access_token, user: res.user });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await threadPathApi.demoLogin();
      saveSession({ token: res.access_token, user: res.user });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-tech-grid grid min-h-screen bg-[#FAF9F7] lg:grid-cols-2">
      {/* Left Brand Showcase */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-900 p-10 text-white lg:flex">
        <Image
          src="/images/hero-textile-mill.jpg"
          alt="Automated textile weaving mill floor"
          fill
          className="object-cover opacity-25"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/80 to-slate-900/85" />

        <Link href="/" className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C2410C] text-white shadow-sm">
            <Factory className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono text-base font-bold tracking-tight">THREADPATH.AI</div>
            <div className="text-xs text-slate-300">
              Enterprise Textile MES &amp; AI Routing
            </div>
          </div>
        </Link>

        <div className="relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-400/30 bg-orange-500/15 px-3 py-1 font-mono text-[11px] font-medium text-orange-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            PLANT 01 · PRODUCTION OPERATIONS
          </div>
          <h1 className="text-3xl font-extrabold leading-tight text-white">
            Zero unplanned line downtime. Sub-millisecond A* breakdown recovery.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Sign in to access the floor digital twin, manage customer work orders, compare
            routing strategies, and export supervisor shift reports.
          </p>
          <div className="grid grid-cols-3 gap-4 border-t border-slate-700 pt-6 text-xs">
            <div>
              <div className="font-mono text-xl font-bold text-white">5 Stages</div>
              <div className="text-slate-300">Mill Pipeline</div>
            </div>
            <div>
              <div className="font-mono text-xl font-bold text-orange-400">&lt;1 ms</div>
              <div className="text-slate-300">Recovery Speed</div>
            </div>
            <div>
              <div className="font-mono text-xl font-bold text-emerald-400">14 Units</div>
              <div className="text-slate-300">Live Telemetry</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 font-mono text-xs text-slate-400">
          THREADPATH.AI · LAHORE TEXTILE MILL · PLANT 01
        </div>
      </div>

      {/* Right Sign-In Card */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md space-y-6 rounded-2xl border border-stone-200 bg-white p-8 shadow-lg">
          <div>
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#C2410C] hover:underline lg:hidden"
            >
              <Factory className="h-4 w-4" />
              Back to ThreadPath AI
            </Link>
            <h2 className="text-2xl font-bold text-slate-900">Supervisor Sign In</h2>
            <p className="mt-1 text-sm text-slate-500">
              Access the ThreadPath AI Operations Console
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={handleDemoLogin}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C2410C] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#9A3412] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            Quick Supervisor Access
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-stone-200" />
            <span className="mx-3 shrink text-xs text-slate-400">or sign in with credentials</span>
            <div className="flex-grow border-t border-stone-200" />
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <label className="block text-xs font-semibold text-slate-700">
              Work Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2.5 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none focus:ring-1 focus:ring-[#C2410C]"
              />
            </label>

            <label className="block text-xs font-semibold text-slate-700">
              Password
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2.5 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none focus:ring-1 focus:ring-[#C2410C]"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4" />
              {busy ? "Signing in..." : "Sign In"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="text-center text-xs text-slate-500">
            New plant operator?{" "}
            <Link href="/register" className="font-semibold text-[#C2410C] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
