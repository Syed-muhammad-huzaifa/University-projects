"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function LandingMotionShell({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          ".hero-stagger",
          { y: 12 },
          {
            y: 0,
            duration: 0.45,
            stagger: 0.06,
            ease: "power3.out",
            clearProps: "transform",
          }
        );

        gsap.fromTo(
          ".hero-card-reveal",
          { y: 16, scale: 0.99 },
          {
            y: 0,
            scale: 1,
            duration: 0.55,
            delay: 0.08,
            ease: "power3.out",
            clearProps: "transform",
          }
        );

        // Smooth 3D card entrance on scroll (never permanently hides opacity)
        gsap.utils.toArray<HTMLElement>(".reveal-group").forEach((group) => {
          const cards = group.querySelectorAll(".reveal-item");
          if (!cards.length) return;
          gsap.fromTo(
            cards,
            { y: 20, scale: 0.985 },
            {
              y: 0,
              scale: 1,
              duration: 0.5,
              stagger: 0.07,
              ease: "power2.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: group,
                start: "top 90%",
                once: true,
              },
            }
          );
        });

        // True ScrollTrigger Scrub Parallax on background waves & mill photographs
        gsap.utils.toArray<HTMLElement>(".parallax-slow").forEach((el) => {
          gsap.fromTo(
            el,
            { yPercent: -6 },
            {
              yPercent: 6,
              ease: "none",
              scrollTrigger: {
                trigger: el.parentElement || el,
                start: "top bottom",
                end: "bottom top",
                scrub: 1.1,
              },
            }
          );
        });

        gsap.utils.toArray<HTMLElement>(".parallax-media").forEach((el) => {
          gsap.fromTo(
            el,
            { yPercent: -5, scale: 1.08 },
            {
              yPercent: 5,
              scale: 1.08,
              ease: "none",
              scrollTrigger: {
                trigger: el.parentElement || el,
                start: "top bottom",
                end: "bottom top",
                scrub: 1,
              },
            }
          );
        });
      }, rootRef);
      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return <div ref={rootRef}>{children}</div>;
}
