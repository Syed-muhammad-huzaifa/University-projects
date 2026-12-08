"use client";

import { useRef } from "react";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  idPrefix?: string;
}

export function OtpInput({
  value,
  onChange,
  disabled = false,
  idPrefix = "otp",
}: OtpInputProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  function focusIndex(idx: number) {
    const clamped = Math.max(0, Math.min(5, idx));
    inputsRef.current[clamped]?.focus();
  }

  function handleChange(idx: number, raw: string) {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = digits.slice();
      next[idx] = "";
      onChange(next.join(""));
      return;
    }

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6);
      onChange(pasted);
      focusIndex(Math.min(pasted.length, 5));
      return;
    }

    const next = digits.slice();
    next[idx] = cleaned;
    onChange(next.join(""));
    if (idx < 5) {
      focusIndex(idx + 1);
    }
  }

  function handleKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      e.preventDefault();
      const next = digits.slice();
      next[idx - 1] = "";
      onChange(next.join(""));
      focusIndex(idx - 1);
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      focusIndex(idx - 1);
    } else if (e.key === "ArrowRight" && idx < 5) {
      e.preventDefault();
      focusIndex(idx + 1);
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted) {
      onChange(pasted);
      focusIndex(Math.min(pasted.length, 5));
    }
  }

  return (
    <div
      className="grid grid-cols-6 gap-1.5 sm:gap-2"
      role="group"
      aria-label="6-digit authenticator code"
    >
      {digits.map((digit, idx) => {
        const filled = digit.length === 1;
        return (
          <input
            key={idx}
            id={`${idPrefix}-${idx}`}
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={idx === 0 ? "one-time-code" : "off"}
            maxLength={6}
            disabled={disabled}
            value={digit}
            aria-label={`Digit ${idx + 1}`}
            placeholder="•"
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
            className={`h-11 sm:h-12 w-full rounded-xl border text-center font-mono text-lg sm:text-xl font-semibold outline-none transition-all placeholder:text-zinc-700 disabled:opacity-50 ${
              filled
                ? "border-emerald-500/60 bg-emerald-950/20 text-white shadow-[0_0_16px_rgba(52,211,153,0.12)]"
                : "border-zinc-800 bg-zinc-950 text-zinc-100"
            } focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20`}
          />
        );
      })}
    </div>
  );
}
