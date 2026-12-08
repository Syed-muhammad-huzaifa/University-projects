"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  User,
} from "lucide-react";

function evaluatePasswordStrength(pw: string): {
  score: number;
  label: string;
  barColor: string;
  textColor: string;
} {
  if (!pw) {
    return {
      score: 0,
      label: "Minimum 8 characters",
      barColor: "bg-zinc-800",
      textColor: "text-zinc-500",
    };
  }
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;

  if (pw.length < 8) {
    return {
      score: 1,
      label: `${8 - pw.length} more character(s) needed`,
      barColor: "bg-rose-500",
      textColor: "text-rose-400",
    };
  }
  if (score <= 2) {
    return {
      score: 2,
      label: "Fair password",
      barColor: "bg-amber-400",
      textColor: "text-amber-300",
    };
  }
  if (score === 3) {
    return {
      score: 3,
      label: "Good password",
      barColor: "bg-zinc-200",
      textColor: "text-zinc-300",
    };
  }
  return {
    score: 4,
    label: "Strong password",
    barColor: "bg-emerald-400",
    textColor: "text-emerald-400",
  };
}

export function RegisterForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const strength = evaluatePasswordStrength(password);
  const passwordsMatch =
    confirmPassword.length === 0 || password === confirmPassword;
  const bothMatchConfirmed =
    confirmPassword.length > 0 && password === confirmPassword;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Registration failed.");
        return;
      }

      router.push(data.nextStep ?? "/setup-2fa");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-1">
        <label
          htmlFor="register-username"
          className="block text-xs font-medium text-zinc-300"
        >
          Username
        </label>
        <div className="relative">
          <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            id="register-username"
            name="username"
            type="text"
            autoComplete="username"
            required
            minLength={3}
            maxLength={32}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. aseem_raheem"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-9 pr-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-400/15"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="register-password"
          className="block text-xs font-medium text-zinc-300"
        >
          Password
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            id="register-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-9 pr-10 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-400/15"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="space-y-1">
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((segment) => (
              <div
                key={segment}
                className={`h-1 rounded-full transition-colors duration-300 ${
                  strength.score >= segment ? strength.barColor : "bg-zinc-800"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className={strength.textColor}>{strength.label}</span>
            <span className="font-mono text-zinc-500">bcrypt-12</span>
          </div>
        </div>
      </div>

      <div className="space-y-1">
        <label
          htmlFor="register-confirm-password"
          className="block text-xs font-medium text-zinc-300"
        >
          Confirm Password
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            id="register-confirm-password"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            className={`w-full rounded-xl border bg-zinc-950 pl-9 pr-10 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition focus:ring-2 ${
              passwordsMatch
                ? "border-zinc-800 focus:border-emerald-400/70 focus:ring-emerald-400/15"
                : "border-rose-500/60 focus:border-rose-400 focus:ring-rose-500/20"
            }`}
          />
          {bothMatchConfirmed && (
            <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-400" />
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Creating Account...</span>
          </>
        ) : (
          <span>Create Account &amp; Setup 2FA</span>
        )}
      </button>

      <p className="pt-1 text-center text-xs text-zinc-400">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-zinc-100 underline underline-offset-4 decoration-zinc-600 hover:decoration-zinc-200"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
