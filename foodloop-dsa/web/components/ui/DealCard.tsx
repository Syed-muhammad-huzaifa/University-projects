"use client";

import Link from "next/link";
import { getCategoryStyle } from "@/lib/categoryTheme";
import type { FoodRecord } from "@/lib/types";
import { Clock, Heart, MapPin } from "lucide-react";

interface Props {
  food: FoodRecord;
  distanceKm?: number;
  isFavorite?: boolean;
  onToggleFavorite?: (donor: string) => void;
  onReserve?: (food: FoodRecord) => void;
  reserveHref?: string;
  busy?: boolean;
}

/** One surplus box: photo on top, details below. */
export function DealCard({
  food,
  distanceKm,
  isFavorite = false,
  onToggleFavorite,
  onReserve,
  reserveHref,
  busy = false,
}: Props) {
  const style = getCategoryStyle(food.category);
  const isUrgent = food.expiryHoursLeft <= 2.5;

  const reserveClass =
    "rounded-full bg-[#07261d] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[28px] bg-white shadow-sm ring-1 ring-slate-200/70 transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-44 shrink-0 overflow-hidden bg-slate-200">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={style.imageSrc}
          alt={food.name}
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-[#c8f560] px-3 py-1 text-xs font-extrabold text-[#07261d] tabular-nums">
          {Math.round(food.discountPercent)}% off
        </span>
        <span
          className={`absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
            isUrgent ? "bg-amber-400 text-slate-950" : "bg-white/90 text-slate-800"
          }`}
        >
          <Clock className="h-3 w-3" />
          {food.expiryHoursLeft.toFixed(1)}h left
        </span>
        {onToggleFavorite && (
          <button
            type="button"
            onClick={() => onToggleFavorite(food.donor)}
            aria-label="Add to favourites"
            className={`absolute right-3 top-3 rounded-full p-2 transition ${
              isFavorite ? "bg-white text-rose-500" : "bg-white/80 text-slate-600 hover:text-rose-500"
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="min-w-0">
          <h3 className="truncate text-base font-extrabold text-slate-900">{food.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
            <MapPin className="h-3 w-3 shrink-0 text-emerald-600" />
            <span className="truncate">
              {food.donor} · {food.area}
              {distanceKm !== undefined ? ` · ${distanceKm} km` : ""}
            </span>
          </p>
        </div>

        <p className="text-xs font-semibold text-slate-500">
          {food.quantity} {food.quantity === 1 ? "box" : "boxes"} left
        </p>

        <div className="mt-auto flex items-end justify-between gap-2">
          <div className="tabular-nums">
            <div className="text-xs text-slate-400 line-through">Rs {Math.round(food.originalPrice).toLocaleString()}</div>
            <div className="whitespace-nowrap text-2xl font-black text-[#07261d]">Rs {Math.round(food.discountedPrice).toLocaleString()}</div>
          </div>
          {onReserve ? (
            <button type="button" disabled={busy} onClick={() => onReserve(food)} className={reserveClass}>
              Reserve
            </button>
          ) : (
            <Link href={reserveHref || "/auth?mode=login"} className={reserveClass}>
              Reserve
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
