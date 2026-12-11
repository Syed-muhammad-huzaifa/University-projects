"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./Reveal";

/** Interactive: how much a shopper could save and how many meals they rescue. */
export function SavingsCalculator() {
  const [boxes, setBoxes] = useState(3);
  const menu = 950; // typical menu price of a box
  const paid = 290; // typical rescue price
  const perMonth = boxes * 4;
  const saved = perMonth * (menu - paid);
  const co2 = Math.round(perMonth * 2.5);

  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <Reveal>
        <div className="grid gap-10 overflow-hidden rounded-[40px] bg-[#c8f560] p-8 text-[#07261d] sm:p-14 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest">Try it</p>
            <h2 className="mt-3 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
              How much could you save?
            </h2>
            <p className="mt-3 max-w-sm text-sm font-medium text-[#07261d]/70">
              Move the slider. We use a typical box: menu price Rs {menu}, rescue price Rs {paid}.
            </p>

            <label htmlFor="boxes" className="mt-8 block text-sm font-bold">
              Boxes per week: <span className="rounded-lg bg-[#07261d] px-2 py-0.5 text-[#c8f560]">{boxes}</span>
            </label>
            <input
              id="boxes"
              type="range"
              min={1}
              max={14}
              value={boxes}
              onChange={(e) => setBoxes(Number(e.target.value))}
              className="mt-3 w-full accent-[#07261d]"
            />
          </div>

          <div className="flex flex-col justify-between gap-6 rounded-[28px] bg-[#07261d] p-7 text-white">
            <div>
              <div className="text-sm text-emerald-100/70">You save every month</div>
              <div className="text-5xl font-black tabular-nums text-[#c8f560] sm:text-6xl">Rs {saved.toLocaleString()}</div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-2xl font-black tabular-nums">{perMonth}</div>
                <div className="text-emerald-100/60">meals rescued</div>
              </div>
              <div>
                <div className="text-2xl font-black tabular-nums">{co2} kg</div>
                <div className="text-emerald-100/60">CO₂ not released</div>
              </div>
            </div>
            <Link href="/auth?mode=signup" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-extrabold text-[#07261d] transition hover:bg-[#c8f560]">
              Start saving <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
