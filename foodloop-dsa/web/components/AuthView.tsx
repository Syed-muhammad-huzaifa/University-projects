"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { UserRole } from "@/lib/auth";
import { NEIGHBORHOODS } from "@/lib/geo";
import {
  ArrowLeft,
  HeartHandshake,
  Leaf,
  Lock,
  Mail,
  ShoppingBag,
  Sparkles,
  Store,
  User,
} from "lucide-react";

interface Props {
  initialMode: "login" | "signup";
  initialRole: UserRole;
}

const DEMO_ACCOUNTS = [
  {
    role: "customer" as UserRole,
    title: "Shopper",
    subtitle: "Sara Ahmed · Clifton",
    email: "sara@foodloop.pk",
    icon: ShoppingBag,
  },
  {
    role: "partner" as UserRole,
    title: "Store",
    subtitle: "Kolachi Restaurant · Clifton",
    email: "kolachi@foodloop.pk",
    icon: Store,
  },
  {
    role: "ngo" as UserRole,
    title: "Shelter",
    subtitle: "Edhi Community Kitchen · Saddar",
    email: "edhi@foodloop.pk",
    icon: HeartHandshake,
  },
];

export function AuthView({ initialMode, initialRole }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [area, setArea] = useState("Clifton");
  const [organizationName, setOrganizationName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDemoLogin(demoEmail: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: demoEmail, password: "Demo@123" }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (!json.ok) {
        setError(json.message || "Demo sign in failed");
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password, role, area, organizationName };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (!json.ok) {
        setError(json.message || "Authentication failed");
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7f4] p-4 sm:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-6xl overflow-hidden rounded-[36px] bg-white shadow-2xl shadow-slate-900/10 lg:grid-cols-12">
        {/* Left Full-Bleed Editorial Photo Panel */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-[#07261d] p-8 text-white lg:col-span-5 lg:p-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hero-food.jpg"
            alt="FoodLoop surplus rescue"
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07261d] via-[#07261d]/80 to-[#07261d]/70" />

          <div className="relative z-10 space-y-5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to home
            </Link>

            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-400 text-[#07261d]">
                <Leaf className="h-5 w-5" />
              </div>
              <span className="text-xl font-extrabold">FoodLoop</span>
            </div>

            <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">
              Good food,{" "}
              <span className="font-display italic font-semibold text-emerald-300">
                not wasted.
              </span>
            </h1>
          </div>

          {/* 1-Click Demo Portals */}
          <div className="relative z-10 mt-8 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              Try a demo account
            </div>
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  disabled={busy}
                  onClick={() => handleDemoLogin(acc.email)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl bg-white/10 p-3 text-left backdrop-blur-md transition hover:bg-white/20 disabled:opacity-50"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{acc.title}</div>
                      <div className="text-[11px] text-emerald-100/75">{acc.subtitle}</div>
                    </div>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#07261d]">
                    Open
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-col justify-center p-7 sm:p-12 lg:col-span-7">
          <div className="mx-auto w-full max-w-md">
            <h2 className="text-3xl font-black tracking-tight text-[#07261d]">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="mb-6 mt-1 text-sm text-slate-500">
              {mode === "login" ? "Sign in to see today's boxes." : "It takes less than a minute."}
            </p>
            <div className="flex gap-1.5 rounded-full bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`flex-1 rounded-full py-3 text-sm font-bold transition ${
                  mode === "login"
                    ? "bg-[#07261d] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                className={`flex-1 rounded-full py-3 text-sm font-bold transition ${
                  mode === "signup"
                    ? "bg-[#07261d] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Sign up
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
              {mode === "signup" && (
                <>
                  <div>
                    <label className="mb-1.5 block text-sm font-bold text-slate-700">
                      I am a
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "customer", label: "Shopper", icon: ShoppingBag },
                        { id: "partner", label: "Store", icon: Store },
                        { id: "ngo", label: "Shelter", icon: HeartHandshake },
                      ].map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setRole(r.id as UserRole)}
                          className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3 text-xs font-bold transition ${
                            role === r.id
                              ? "border-[#07261d] bg-[#07261d] text-white"
                              : "border-slate-200 bg-white text-slate-600 hover:border-emerald-600"
                          }`}
                        >
                          <r.icon className="h-5 w-5" />
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-bold text-slate-700">
                        Full name
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Bilal Raza"
                          className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-bold text-slate-700">
                        Area
                      </label>
                      <select
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      >
                        {NEIGHBORHOODS.map((a) => (
                          <option key={a}>{a}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {(role === "partner" || role === "ngo") && (
                    <div>
                      <label className="mb-1.5 block text-sm font-bold text-slate-700">
                        {role === "partner"
                          ? "Store name"
                          : "Shelter name"}
                      </label>
                      <input
                        required
                        value={organizationName}
                        onChange={(e) => setOrganizationName(e.target.value)}
                        placeholder={
                          role === "partner" ? "Delizia Bakery" : "JDC Welfare Kitchen"
                        }
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      />
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-700">
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    required
                    type="password"
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                  />
                </div>
              </div>

              <button
                disabled={busy}
                type="submit"
                className="w-full rounded-full bg-[#07261d] py-4 text-sm font-extrabold text-white shadow-lg shadow-[#07261d]/20 transition hover:bg-emerald-800 disabled:opacity-50"
              >
                {busy
                  ? "Please wait..."
                  : mode === "login"
                    ? "Sign in"
                    : "Create account"}
              </button>
            </form>
            <p className="mt-6 text-center text-sm text-slate-500">
              {mode === "login" ? "New here? " : "Already have an account? "}
              <button type="button" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(null); }} className="font-bold text-emerald-700 hover:underline">
                {mode === "login" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
