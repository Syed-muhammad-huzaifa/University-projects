"use client";

import { useState } from "react";
import { NEIGHBORHOODS } from "@/lib/geo";
import { CheckCircle2, PlusCircle, TrendingDown } from "lucide-react";

interface Props {
  defaultStore?: string;
  defaultArea?: string;
  busy: boolean;
  onPublish: (payload: Record<string, string | number>) => Promise<void>;
}

export function PublishBoxForm({ defaultStore, defaultArea, busy, onPublish }: Props) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Cooked Meals");
  const [quantity, setQuantity] = useState("6");
  const [originalPrice, setOriginalPrice] = useState("1200");
  const [discountedPrice, setDiscountedPrice] = useState("350");
  const [expiryHoursLeft, setExpiryHoursLeft] = useState("2.5");
  const [donor, setDonor] = useState(
    defaultStore && defaultStore !== "All" ? defaultStore : ""
  );
  const [area, setArea] = useState(defaultArea || "Clifton");

  const orig = Number(originalPrice) || 0;
  const disc = Number(discountedPrice) || 0;
  const invalidPrice = orig > 0 && disc > orig;
  const pct = orig > 0 ? Math.max(0, Math.round(((orig - disc) / orig) * 100)) : 0;

  return (
    <section className="rounded-[28px] bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <PlusCircle className="h-5 w-5 text-emerald-600" />
          Add a surplus box
        </h3>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
          <TrendingDown className="h-3 w-3" />
          {pct}% OFF
        </span>
      </div>

      {invalidPrice && (
        <div className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
          Sale price cannot be higher than the normal price.
        </div>
      )}

      <form
        className="mt-4 grid gap-3 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          await onPublish({
            name,
            category,
            quantity: Number(quantity),
            originalPrice: Number(originalPrice),
            discountedPrice: Number(discountedPrice),
            expiryHoursLeft: Number(expiryHoursLeft),
            donor,
            area,
          });
          setName("");
        }}
      >
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Box name, e.g. Croissant & Muffin Box"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 outline-none focus:border-emerald-600 focus:bg-white sm:col-span-2"
        />
        <input
          required
          value={donor}
          onChange={(e) => setDonor(e.target.value)}
          placeholder="Store name"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
        />
        <select
          value={area}
          onChange={(e) => setArea(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900"
        >
          {NEIGHBORHOODS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900"
        >
          <option>Cooked Meals</option>
          <option>Bakery</option>
          <option>Cafe &amp; Snacks</option>
          <option>Produce</option>
          <option>Dairy</option>
          <option>Groceries</option>
        </select>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Number of boxes
          </label>
          <input
            required
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Normal price per box (PKR)
          </label>
          <input
            required
            type="number"
            min={50}
            value={originalPrice}
            onChange={(e) => setOriginalPrice(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Your sale price per box (PKR)
          </label>
          <input
            required
            type="number"
            min={1}
            value={discountedPrice}
            onChange={(e) => setDiscountedPrice(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Hours left to collect
          </label>
          <input
            required
            type="number"
            step="0.1"
            min={0.2}
            value={expiryHoursLeft}
            onChange={(e) => setExpiryHoursLeft(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900"
          />
        </div>
        <button
          disabled={busy || invalidPrice}
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#07261d] px-4 py-3 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-50 sm:col-span-2"
        >
          <CheckCircle2 className="h-4 w-4" />
          Add box
        </button>
      </form>
    </section>
  );
}
