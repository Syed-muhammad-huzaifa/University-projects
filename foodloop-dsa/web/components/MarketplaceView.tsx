"use client";

import { useMemo, useState } from "react";
import type { FoodRecord } from "@/lib/types";
import { Search, Utensils } from "lucide-react";
import { DealCard } from "@/components/ui/DealCard";

interface Props {
  foods: FoodRecord[];
  busy: boolean;
  onReserveClick: (food: FoodRecord) => void;
}

const CATEGORIES = ["All", "Cooked Meals", "Bakery", "Cafe & Snacks", "Produce", "Dairy", "Groceries"];

export function MarketplaceView({ foods, busy, onReserveClick }: Props) {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");

  // Boxes that expire soonest come first.
  const deals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return foods
      .filter((f) => {
        if (f.status !== "Pending" && f.status !== "Failed") return false;
        if (f.quantity <= 0 || f.expiryHoursLeft <= 0) return false;
        if (category !== "All" && f.category !== category) return false;
        if (q && !`${f.name} ${f.donor} ${f.category} ${f.area}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.expiryHoursLeft - b.expiryHoursLeft);
  }, [foods, category, search]);

  const totalBoxes = deals.reduce((sum, f) => sum + f.quantity, 0);

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] bg-[#07261d] px-6 py-5 text-white shadow-sm">
        <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
          {totalBoxes} boxes available
        </h1>
        <p className="mt-0.5 text-xs text-emerald-200">
          Reserve a box, then show your code at the store to collect it.
        </p>
      </section>

      <section className="space-y-3 rounded-[28px] bg-white p-5 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search food or store, e.g. biryani"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? "bg-[#07261d] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {deals.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Utensils className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-slate-800">No boxes found</h3>
          <p className="mt-1 text-xs text-slate-500">Try a different search or category.</p>
        </div>
      ) : (
        <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {deals.map((food) => (
            <DealCard key={food.foodId} food={food} onReserve={onReserveClick} busy={busy} />
          ))}
        </section>
      )}
    </div>
  );
}
