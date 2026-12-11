"use client";

import { useMemo, useState } from "react";
import { estimateNeighborhoodKm, NEIGHBORHOODS } from "@/lib/geo";
import type { FoodRecord, WasteReport } from "@/lib/types";
import { Heart, Search, Utensils } from "lucide-react";
import { DealCard } from "@/components/ui/DealCard";

interface Props {
  foods: FoodRecord[];
  wasteReport: WasteReport;
  buyerArea: string;
  onAreaChange: (area: string) => void;
  busy: boolean;
  onReserveClick: (food: FoodRecord) => void;
  onSortRequest: (field: string) => Promise<void>;
  onSearchRequest: (query: string) => Promise<void>;
  sortedOverride: FoodRecord[] | null;
  onClearOverride: () => void;
}

const CATEGORIES = [
  "All",
  "Cooked Meals",
  "Bakery",
  "Cafe & Snacks",
  "Produce",
  "Dairy",
  "Groceries",
];

export function MarketplaceView({
  foods,
  wasteReport,
  buyerArea,
  onAreaChange,
  busy,
  onReserveClick,
  onSortRequest,
  onSearchRequest,
  sortedOverride,
  onClearOverride,
}: Props) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(["Pie in the Sky", "Kolachi Restaurant"]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("priority");

  const toggleFavorite = (donor: string) => {
    setFavorites((prev) =>
      prev.includes(donor) ? prev.filter((d) => d !== donor) : [...prev, donor]
    );
  };

  const sourceFoods = sortedOverride ?? foods;

  const availableDeals = useMemo(() => {
    return sourceFoods.filter((f) => {
      if (f.status !== "Pending" && f.status !== "Failed") return false;
      if (f.quantity <= 0 || f.expiryHoursLeft <= 0) return false;
      if (selectedCategory !== "All" && f.category !== selectedCategory) return false;
      if (favoritesOnly && !favorites.includes(f.donor)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${f.name} ${f.donor} ${f.category} ${f.area}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sourceFoods, selectedCategory, favoritesOnly, favorites, searchQuery]);

  const totalBoxes = availableDeals.reduce((sum, f) => sum + f.quantity, 0);
  const maxOff = Math.round(Math.max(0, ...availableDeals.map((f) => f.discountPercent)));

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-[28px] bg-[#07261d] px-6 py-5 text-white shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            Near {buyerArea}
          </span>
          <h1 className="mt-0.5 text-xl font-extrabold tracking-tight sm:text-2xl">
            {totalBoxes} boxes available · up to {maxOff}% off
          </h1>
        </div>

        <div className="flex shrink-0 gap-3">
          <div className="rounded-2xl bg-white/10 px-4 py-3 text-center">
            <div className="text-[11px] text-emerald-200">Meals saved</div>
            <div className="text-xl font-extrabold">{wasteReport.totalServingsDelivered}</div>
          </div>
          <div className="rounded-2xl bg-white/10 px-4 py-3 text-center">
            <div className="text-[11px] text-emerald-200">You saved</div>
            <div className="text-xl font-extrabold text-amber-300">
              PKR {Math.round(wasteReport.totalCustomerSavings).toLocaleString()}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3 rounded-[28px] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <form
            className="relative flex-1"
            onSubmit={async (e) => {
              e.preventDefault();
              if (searchQuery.trim()) await onSearchRequest(searchQuery.trim());
              else onClearOverride();
            }}
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!e.target.value.trim()) onClearOverride();
              }}
              placeholder="Search food or store, e.g. biryani, bakery"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-24 text-xs text-slate-900 outline-none focus:border-emerald-600 focus:bg-white sm:text-sm"
            />
            <button
              disabled={busy}
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-[#07261d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            <select
              value={buyerArea}
              onChange={(e) => onAreaChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700"
            >
              {NEIGHBORHOODS.map((a) => (
                <option key={a} value={a}>
                  Near {a}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={async (e) => {
                setSortBy(e.target.value);
                await onSortRequest(e.target.value);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700"
            >
              <option value="priority">Recommended</option>
              <option value="expiry">Closing soonest</option>
              <option value="price">Lowest price</option>
              <option value="discount">Biggest discount</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? "bg-[#07261d] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setFavoritesOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              favoritesOnly
                ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${favoritesOnly ? "fill-current" : ""}`} />
            Favourites
          </button>
        </div>
      </section>

      {availableDeals.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Utensils className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-slate-800">
            No boxes found
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Try a different search or category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("All");
              setFavoritesOnly(false);
              setSearchQuery("");
              onClearOverride();
            }}
            className="mt-4 rounded-full bg-[#07261d] px-5 py-2 text-xs font-bold text-white transition hover:bg-emerald-900"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {availableDeals.map((food) => (
            <DealCard
              key={food.foodId}
              food={food}
              distanceKm={estimateNeighborhoodKm(buyerArea, food.area)}
              isFavorite={favorites.includes(food.donor)}
              onToggleFavorite={toggleFavorite}
              onReserve={onReserveClick}
              busy={busy}
            />
          ))}
        </section>
      )}
    </div>
  );
}
