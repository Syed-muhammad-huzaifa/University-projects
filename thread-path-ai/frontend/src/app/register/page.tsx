"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Factory, UserPlus } from "lucide-react";
import { threadPathApi } from "@/lib/api";
import { saveSession } from "@/lib/auth";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [plantName, setPlantName] = useState("Lahore Textile Mill · Plant 01");
  const [role, setRole] = useState<"supervisor" | "operator">("supervisor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await threadPathApi.register({
        full_name: fullName,
        email,
        password,
        plant_name: plantName,
        role,
      });
      saveSession({ token: res.access_token, user: res.user });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-tech-grid flex min-h-screen items-center justify-center bg-[#FAF9F7] px-4 py-10">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-lg sm:p-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-mono text-sm font-bold text-slate-900">
            <Factory className="h-5 w-5 text-[#C2410C]" />
            THREADPATH.AI
          </Link>
          <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#9A3412]">
            OPERATOR ACCESS
          </span>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900">Create Operator Account</h1>
          <p className="mt-1 text-xs text-slate-500">
            Provision access to the ThreadPath AI Production Control Console
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <label className="block text-xs font-semibold text-slate-700">
            Full Name
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Syed Muhammad Huzaifa"
              className="mt-1.5 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none"
            />
          </label>

          <label className="block text-xs font-semibold text-slate-700">
            Work Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@threadpath.ai"
              className="mt-1.5 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-700">
              Role
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "supervisor" | "operator")}
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-2.5 py-2 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none"
              >
                <option value="supervisor">Plant Supervisor</option>
                <option value="operator">Line Operator</option>
              </select>
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              Plant Facility
              <input
                type="text"
                value={plantName}
                onChange={(e) => setPlantName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-2.5 py-2 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-slate-700">
            Password (min 6 chars)
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C2410C] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#9A3412] disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            {busy ? "Creating Account..." : "Register & Open Console"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="text-center text-xs text-slate-500">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-[#C2410C] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
