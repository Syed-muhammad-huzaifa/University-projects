"use client";

import { useState } from "react";
import { getCategoryStyle } from "@/lib/categoryTheme";
import type { FoodRecord } from "@/lib/types";
import { Clock, MapPin, Minus, Plus, ShoppingBag, X } from "lucide-react";

interface Props {
  food: FoodRecord;
  defaultBuyerName: string;
  busy: boolean;
  onClose: () => void;
  onConfirm: (
    foodId: number,
    buyerName: string,
    portions: number,
    note: string
  ) => Promise<void>;
}

export function ReserveModal({
  food,
  defaultBuyerName,
  busy,
  onClose,
  onConfirm,
}: Props) {
  const [buyerName, setBuyerName] = useState(defaultBuyerName);
  const [portions, setPortions] = useState(1);
  const [note, setNote] = useState("");

  const style = getCategoryStyle(food.category);
  const maxPortions = Math.max(1, food.quantity);
  const totalPay = food.discountedPrice * portions;
  const totalSavings = Math.max(0, (food.originalPrice - food.discountedPrice) * portions);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div
          className={`flex items-start justify-between gap-3 bg-gradient-to-r ${style.stripBg} px-6 py-5`}
        >
          <div>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badgeBg} ${style.badgeText}`}
            >
              {style.emoji} {Math.round(food.discountPercent)}% OFF · {food.quantity} left
            </span>
            <h3 className="mt-2 text-lg font-extrabold text-slate-900">{food.name}</h3>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
              <MapPin className="h-3.5 w-3.5 text-emerald-700" />
              {food.donor} · {food.area}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl bg-white/80 p-1.5 text-slate-500 hover:bg-white hover:text-slate-900"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {/* Box Count Stepper */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-[#f9faf8] px-4 py-3">
            <div>
              <div className="text-xs font-bold text-slate-900">How many boxes?</div>
              <div className="text-[11px] text-slate-500">
                PKR {Math.round(food.discountedPrice).toLocaleString()} per box
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={portions <= 1}
                onClick={() => setPortions((p) => Math.max(1, p - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-8 text-center font-mono text-sm font-bold text-slate-900">
                {portions}
              </span>
              <button
                type="button"
                disabled={portions >= maxPortions}
                onClick={() => setPortions((p) => Math.min(maxPortions, p + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-center text-xs">
            <div>
              <div className="text-slate-500">You pay</div>
              <div className="mt-0.5 text-base font-extrabold text-[#07261d]">
                PKR {Math.round(totalPay).toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-slate-500">You save</div>
              <div className="mt-0.5 text-base font-extrabold text-amber-600">
                PKR {Math.round(totalSavings).toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Time left</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-sm font-bold text-slate-800">
                <Clock className="h-3.5 w-3.5 text-amber-600" />
                {food.expiryHoursLeft.toFixed(1)}h
              </div>
            </div>
          </div>

          <form
            className="mt-4 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              await onConfirm(food.foodId, buyerName.trim(), portions, note.trim());
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Name for pickup
              </label>
              <input
                required
                autoFocus
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="e.g. Sara Ahmed"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Note for the store (optional)
              </label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. I will come in 20 minutes"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                disabled={busy || !buyerName.trim()}
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#07261d] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-50"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Reserve {portions} {portions === 1 ? "Box" : "Boxes"} · PKR{" "}
                {Math.round(totalPay).toLocaleString()}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
