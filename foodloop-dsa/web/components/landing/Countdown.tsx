"use client";

import { useEffect, useState } from "react";

/** Live ticking HH:MM:SS countdown starting from `hours` left. */
export function Countdown({ hours, className = "" }: { hours: number; className?: string }) {
  const [seconds, setSeconds] = useState(Math.max(0, Math.round(hours * 3600)));

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return <span className={`tabular-nums ${className}`}>{`${pad(h)}:${pad(m)}:${pad(s)}`}</span>;
}
