"use client";

import React, { useEffect, useRef } from "react";

/** Words light up one by one as the paragraph scrolls through the viewport. */
export function ScrollWords({
  text,
  highlight = [],
}: {
  text: string;
  highlight?: string[];
}) {
  const wrapRef = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const spans = Array.from(wrap.querySelectorAll<HTMLSpanElement>("[data-w]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      spans.forEach((s) => (s.style.opacity = "1"));
      return;
    }

    let raf = 0;
    const update = () => {
      const r = wrap.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the block enters at 85% of the viewport, 1 when it reaches 35%
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.5 + r.height * 0.4)));
      const lit = p * spans.length;
      spans.forEach((s, i) => {
        const o = Math.min(1, Math.max(0, lit - i + 0.6));
        s.style.opacity = String(0.16 + o * 0.84);
      });
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <p ref={wrapRef}>
      {words.map((w, i) => {
        const clean = w.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
        const hl = highlight.includes(clean);
        return (
          <React.Fragment key={i}>
            <span
              data-w
              style={{ opacity: 1, transition: "opacity 0.25s linear" }}
              className={hl ? "font-serif italic text-orange-400" : ""}
            >
              {w}
            </span>{" "}
          </React.Fragment>
        );
      })}
    </p>
  );
}
