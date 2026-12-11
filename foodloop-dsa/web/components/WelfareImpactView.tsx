"use client";

import { useState } from "react";
import type {
  FoodRecord,
  FoodRequest,
  OrderRecord,
  OrganizationRecord,
  WasteReport,
} from "@/lib/types";
import { BarChart3, Clock, HeartHandshake, Leaf, RotateCcw } from "lucide-react";
import { MetricCard } from "@/components/ui/MetricCard";
import { ShelterDispatchPanel } from "./portal/ShelterDispatchPanel";
import { CategoryBreakdownCard } from "./portal/CategoryBreakdownCard";

interface Props {
  foods: FoodRecord[];
  organizations: OrganizationRecord[];
  orders: OrderRecord[];
  pendingRequests: FoodRequest[];
  wasteReport: WasteReport;
  simulationHour: number;
  isNgo: boolean;
  busy: boolean;
  onRunAction: (action: string, payload?: Record<string, string | number>) => Promise<void>;
}

export function WelfareImpactView({
  foods,
  organizations,
  orders,
  pendingRequests,
  wasteReport,
  simulationHour,
  isNgo,
  busy,
  onRunAction,
}: Props) {
  const [subTab, setSubTab] = useState<"shelters" | "analytics">("shelters");

  const orgMap = new Map(organizations.map((o) => [o.orgId, o]));
  const foodMap = new Map(foods.map((f) => [f.foodId, f]));

  const availableBoxCount = foods.reduce(
    (sum, f) =>
      f.status === "Pending" || f.status === "Failed" ? sum + f.quantity : sum,
    0
  );
  const co2SavedKg = (wasteReport.totalServingsDelivered * 2.5).toFixed(1);
  const activeNgoDispatches = orders.filter(
    (o) => o.orgId > 0 && o.status === "Assigned"
  );

  return (
    <div className="space-y-6">
      {/* Clean Top Bar with Demo Clock */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#07261d]">
            Shelters
          </h2>
          <p className="text-xs text-slate-500">
            Send unsold food to welfare kitchens and see how much we saved.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-full bg-[#f8f9f6] px-3 py-1.5 text-xs">
          <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-700">
            <Clock className="h-3.5 w-3.5 text-amber-600" />
            t = {simulationHour.toFixed(1)}h
          </span>
          <button
            disabled={busy}
            onClick={() => onRunAction("advance-time", { hours: 1 })}
            className="rounded-full bg-amber-100 px-2.5 py-1 font-bold text-amber-800 hover:bg-amber-200"
          >
            +1h
          </button>
          <button
            disabled={busy}
            onClick={() => onRunAction("advance-time", { hours: 3 })}
            className="rounded-full bg-amber-100 px-2.5 py-1 font-bold text-amber-800 hover:bg-amber-200"
          >
            +3h
          </button>
          <button
            disabled={busy}
            onClick={() => onRunAction("load-sample")}
            className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-3 py-1 font-semibold text-slate-700 hover:bg-slate-300"
          >
            <RotateCcw className="h-3 w-3" /> Reset demo data
          </button>
        </div>
      </section>

      {/* 3 Simple Impact Metrics */}
      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="CO₂ not released"
          value={`${co2SavedKg} kg`}
          hint={`${wasteReport.totalServingsDelivered} meals saved`}
          highlight="forest"
          icon={<Leaf className="h-3.5 w-3.5" />}
        />
        <MetricCard
          label="Saved by shoppers"
          value={`PKR ${Math.round(wasteReport.totalCustomerSavings).toLocaleString()}`}
          hint="Money kept by families"
          highlight="amber"
        />
        <MetricCard
          label="Food rescued"
          value={`${wasteReport.rescueRatePercent.toFixed(1)}%`}
          hint={`${wasteReport.totalServingsExpired} boxes expired`}
          highlight="emerald"
        />
      </section>

      {/* Clean Focused Panel Switcher */}
      <div className="inline-flex rounded-full bg-white p-1.5 shadow-sm">
        <button
          type="button"
          onClick={() => setSubTab("shelters")}
          className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
            subTab === "shelters"
              ? "bg-[#07261d] text-white"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <HeartHandshake className="h-3.5 w-3.5" />
          Shelter requests ({pendingRequests.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("analytics")}
          className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
            subTab === "analytics"
              ? "bg-[#07261d] text-white"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          Stock by category
        </button>
      </div>

      {subTab === "shelters" ? (
        <ShelterDispatchPanel
          organizations={organizations}
          pendingRequests={pendingRequests}
          activeDispatches={activeNgoDispatches}
          availableBoxCount={availableBoxCount}
          foodMap={foodMap}
          orgMap={orgMap}
          isNgo={isNgo}
          busy={busy}
          onRunAction={onRunAction}
        />
      ) : (
        <CategoryBreakdownCard
          foods={foods}
          busy={busy}
          onRegisterPartner={(payload) => onRunAction("add-org", payload)}
        />
      )}
    </div>
  );
}
