"use client";

import { useMemo, useState } from "react";
import { NEIGHBORHOODS } from "@/lib/geo";
import type { FoodRecord } from "@/lib/types";
import { Building2 } from "lucide-react";

interface Props {
  foods: FoodRecord[];
  busy: boolean;
  onRegisterPartner: (payload: Record<string, string | number>) => Promise<void>;
}

export function CategoryBreakdownCard({ foods, busy, onRegisterPartner }: Props) {
  const [orgName, setOrgName] = useState("");
  const [orgDemand, setOrgDemand] = useState("85");
  const [orgDist, setOrgDist] = useState("4.0");
  const [orgArea, setOrgArea] = useState("Saddar");

  const categoryStats = useMemo(() => {
    const map = new Map<string, { total: number; active: number }>();
    for (const f of foods) {
      const curr = map.get(f.category) || { total: 0, active: 0 };
      curr.total += f.initialQuantity;
      curr.active += f.quantity;
      map.set(f.category, curr);
    }
    return Array.from(map.entries());
  }, [foods]);

  return (
    <section className="space-y-5 rounded-[28px] bg-white p-6 shadow-sm">
      <div>
        <h3 className="text-base font-extrabold text-slate-900">
          Category Supply &amp; Recovery
        </h3>
        <div className="mt-4 space-y-3">
          {categoryStats.map(([cat, stat]) => {
            const claimed = Math.max(0, stat.total - stat.active);
            const pct = stat.total > 0 ? Math.round((claimed / stat.total) * 100) : 0;
            return (
              <div key={cat} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-800">{cat}</span>
                  <span className="text-slate-500">
                    {claimed}/{stat.total} claimed ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <form
        className="grid gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-4"
        onSubmit={async (e) => {
          e.preventDefault();
          await onRegisterPartner({
            name: orgName,
            demandLevel: Number(orgDemand),
            distanceKm: Number(orgDist),
            area: orgArea,
          });
          setOrgName("");
        }}
      >
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 sm:col-span-4">
          <Building2 className="h-3.5 w-3.5 text-emerald-700" />
          Register New Welfare Partner
        </div>
        <input
          required
          value={orgName}
          onChange={(e) => setOrgName(e.target.value)}
          placeholder="Shelter name"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 sm:col-span-2"
        />
        <input
          required
          type="number"
          min={1}
          max={100}
          value={orgDemand}
          onChange={(e) => setOrgDemand(e.target.value)}
          placeholder="Need (1-100)"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
        />
        <input
          required
          type="number"
          step="0.5"
          min={0.5}
          value={orgDist}
          onChange={(e) => setOrgDist(e.target.value)}
          placeholder="Distance (km)"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
        />
        <select
          value={orgArea}
          onChange={(e) => setOrgArea(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 sm:col-span-2"
        >
          {NEIGHBORHOODS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <button
          disabled={busy}
          type="submit"
          className="rounded-xl bg-[#07261d] px-3 py-2 text-xs font-bold text-white hover:bg-emerald-900 sm:col-span-2"
        >
          Register Partner
        </button>
      </form>
    </section>
  );
}
