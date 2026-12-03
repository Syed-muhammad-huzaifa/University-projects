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
        // Animate subtle lift without ever hiding elements at opacity: 0 permanently
        gsap.fromTo(
          ".hero-stagger",
          { y: 14, opacity: 0.01 },
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            stagger: 0.07,
            ease: "power2.out",
            clearProps: "all",
          }
        );

        gsap.fromTo(
          ".hero-card-reveal",
          { y: 18, opacity: 0.01 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            delay: 0.1,
            ease: "power2.out",
            clearProps: "all",
          }
        );

        gsap.utils.toArray<HTMLElement>(".reveal-group").forEach((group) => {
          const cards = group.querySelectorAll(".reveal-item");
          if (!cards.length) return;
          gsap.fromTo(
            cards,
            { y: 14 },
            {
              y: 0,
              duration: 0.45,
              stagger: 0.06,
              ease: "power2.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: group,
                start: "top 92%",
                once: true,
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
