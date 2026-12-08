"use client";

import React, { useEffect, useRef } from "react";

export function HeroLoomCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    const pointer = { x: 0.68, y: 0.45, targetX: 0.68, targetY: 0.45 };

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.targetX = (e.clientX - rect.left) / rect.width;
      pointer.targetY = (e.clientY - rect.top) / rect.height;
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let t = 0;
    const threads = [
      { offset: 0.24, amp: 28, freq: 0.0042, speed: 0.015, color: "rgba(234, 88, 12, 0.42)", width: 1.8 },
      { offset: 0.34, amp: 22, freq: 0.005, speed: 0.012, color: "rgba(251, 146, 60, 0.24)", width: 1.1 },
      { offset: 0.48, amp: 34, freq: 0.0036, speed: 0.018, color: "rgba(16, 185, 129, 0.38)", width: 1.7 },
      { offset: 0.58, amp: 20, freq: 0.0048, speed: 0.01, color: "rgba(148, 163, 184, 0.2)", width: 1.0 },
      { offset: 0.7, amp: 30, freq: 0.0039, speed: 0.014, color: "rgba(234, 88, 12, 0.28)", width: 1.4 },
      { offset: 0.8, amp: 18, freq: 0.0055, speed: 0.011, color: "rgba(16, 185, 129, 0.2)", width: 1.0 },
    ];

    const draw = () => {
      pointer.x += (pointer.targetX - pointer.x) * 0.05;
      pointer.y += (pointer.targetY - pointer.y) * 0.05;

      ctx.clearRect(0, 0, width, height);

      // Subtle vertical warp lines
      const cols = width < 640 ? 10 : 18;
      ctx.lineWidth = 1;
      for (let i = 1; i < cols; i++) {
        const x = (width / cols) * i;
        const dist = Math.abs(x / width - pointer.x);
        const alpha = Math.max(0.03, 0.09 - dist * 0.14);
        ctx.strokeStyle = `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      // Luminous horizontal weft thread waves reacting to cursor
      threads.forEach((th, idx) => {
        ctx.beginPath();
        ctx.strokeStyle = th.color;
        ctx.lineWidth = th.width;
        const baseY = height * th.offset;

        for (let x = 0; x <= width; x += 14) {
          const dx = x / width - pointer.x;
          const dy = th.offset - pointer.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const pull = Math.max(0, 1 - dist * 2.4) * (pointer.y - th.offset) * 110;
          const wave =
            Math.sin(x * th.freq + t * th.speed + idx * 1.4) * th.amp +
            Math.cos(x * th.freq * 0.55 - t * th.speed * 0.8) * (th.amp * 0.45);
          const y = baseY + wave + pull;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Moving shuttle node pulse along primary copper & emerald paths
        if (idx === 0 || idx === 2) {
          const shuttleX = ((t * (idx === 0 ? 2.2 : 1.7) + idx * 240) % (width + 120)) - 60;
          const waveAtShuttle =
            Math.sin(shuttleX * th.freq + t * th.speed + idx * 1.4) * th.amp +
            Math.cos(shuttleX * th.freq * 0.55 - t * th.speed * 0.8) * (th.amp * 0.45);
          const shuttleY = baseY + waveAtShuttle;

          const grad = ctx.createRadialGradient(shuttleX, shuttleY, 0, shuttleX, shuttleY, 18);
          grad.addColorStop(0, idx === 0 ? "rgba(249, 115, 22, 0.9)" : "rgba(16, 185, 129, 0.9)");
          grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(shuttleX, shuttleY, 18, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      if (!reducedMotion) {
        t += 1;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
