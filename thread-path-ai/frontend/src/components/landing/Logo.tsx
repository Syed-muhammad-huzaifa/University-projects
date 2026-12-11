import React from "react";

/** ThreadPath mark: a single thread weaving through three machine nodes. */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tp-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FB923C" />
          <stop offset="1" stopColor="#C2410C" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#tp-bg)" />
      <path
        d="M6.5 21.5C11 21.5 11 10.5 16 10.5S21 21.5 25.5 21.5"
        fill="none"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="6.5" cy="21.5" r="2.4" fill="#fff" />
      <circle cx="16" cy="10.5" r="2.4" fill="#fff" />
      <circle cx="25.5" cy="21.5" r="2.4" fill="#fff" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-bold tracking-tight text-white ${className}`}>
      Thread<span className="text-orange-400">Path</span>
    </span>
  );
}
