"use client";

import { useState } from "react";
import Link from "next/link";
import type { AuthUser } from "@/lib/auth";
import type { FoodRecord } from "@/lib/types";
import { ArrowRight } from "lucide-react";
import { DealCard } from "@/components/ui/DealCard";
import { Reveal } from "./Reveal";

const FILTERS = ["All", "Cooked Meals", "Bakery", "Cafe & Snacks", "Produce", "Dairy"];

export function FeaturedDealsSection({ user, deals }: { user: AuthUser | null; deals: FoodRecord[] }) {
  const [cat, setCat] = useState("All");
  const filtered = cat === "All" ? deals : deals.filter((d) => d.category === cat);
  const href = user ? "/app" : "/auth?mode=login";

  return (
    <section id="deals" className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-700">
                <span className="animate-pulse-ring h-2 w-2 rounded-full bg-emerald-500" /> Live now
              </p>
              <h2 className="mt-3 text-4xl font-black tracking-tight text-[#07261d] sm:text-5xl">Today&apos;s boxes</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setCat(f)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    cat === f ? "bg-[#07261d] text-white" : "bg-white text-slate-600 hover:bg-[#c8f560]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </Reveal>
      </div>

      {filtered.length === 0 ? (
        <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6">
          <div className="rounded-[32px] border-2 border-dashed border-[#07261d]/20 p-14 text-center">
            <p className="text-xl font-black text-[#07261d]">No boxes right now</p>
            <p className="mt-1 text-sm text-slate-500">Stores post new boxes at closing time. Check back soon.</p>
          </div>
        </div>
      ) : (
        <div className="mt-10 flex snap-x gap-6 overflow-x-auto px-4 pb-6 sm:px-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]">
          {filtered.slice(0, 8).map((deal) => (
            <div key={deal.foodId} className="w-[300px] shrink-0 snap-start">
              <DealCard food={deal} reserveHref={href} />
            </div>
          ))}
          <Link href={href} className="group flex w-[220px] shrink-0 snap-start flex-col items-center justify-center gap-3 rounded-[28px] bg-[#07261d] text-white">
            <span className="text-lg font-black">See all {deals.length}</span>
            <ArrowRight className="h-6 w-6 transition group-hover:translate-x-2" />
          </Link>
        </div>
      )}
    </section>
  );
}
