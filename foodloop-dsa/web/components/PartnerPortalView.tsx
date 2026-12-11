"use client";

import { useMemo, useState } from "react";
import type { FoodRecord, OrderRecord, WasteReport } from "@/lib/types";
import { HeartHandshake, PlusCircle, Store, Ticket } from "lucide-react";
import { MetricCard } from "@/components/ui/MetricCard";
import { PublishBoxForm } from "./portal/PublishBoxForm";
import { CounterQueuePanel } from "./portal/CounterQueuePanel";

interface Props {
  foods: FoodRecord[];
  orders: OrderRecord[];
  wasteReport: WasteReport;
  defaultStore?: string;
  defaultArea?: string;
  busy: boolean;
  onRunAction: (action: string, payload?: Record<string, string | number>) => Promise<void>;
}

export function PartnerPortalView({
  foods,
  orders,
  wasteReport,
  defaultStore,
  defaultArea,
  busy,
  onRunAction,
}: Props) {
  const [selectedStore, setSelectedStore] = useState(defaultStore || "All");
  const [panel, setPanel] = useState<"counter" | "publish">("counter");

  const stores = useMemo(() => {
    const set = new Set(foods.map((f) => f.donor).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [foods]);

  const foodMap = new Map(foods.map((f) => [f.foodId, f]));

  const storeFoods = foods.filter(
    (f) => selectedStore === "All" || f.donor === selectedStore
  );
  const counterQueue = orders.filter((o) => {
    if (o.status !== "Assigned" || o.orgId > 0) return false;
    if (selectedStore === "All") return true;
    return foodMap.get(o.foodId)?.donor === selectedStore;
  });

  const storeRevenue =
    selectedStore === "All"
      ? wasteReport.totalRescuedRevenue
      : orders.reduce((sum, o) => {
          if (o.status !== "Delivered" || o.orgId > 0) return sum;
          if (foodMap.get(o.foodId)?.donor !== selectedStore) return sum;
          return sum + o.totalPaidPrice;
        }, 0);
  const totalSystemBoxes = foods.reduce(
    (sum, f) =>
      f.status === "Pending" || f.status === "Failed" ? sum + f.quantity : sum,
    0
  );
  const storeBoxesLive = storeFoods.reduce(
    (sum, f) =>
      f.status === "Pending" || f.status === "Failed" ? sum + f.quantity : sum,
    0
  );

  return (
    <div className="space-y-6">
      {/* Clean Header & Quick Actions */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#07261d]">My Store</h2>
            <p className="text-xs text-slate-500">
              Add new boxes and hand over reserved orders.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedStore}
            onChange={(e) => setSelectedStore(e.target.value)}
            className="rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700"
          >
            {stores.map((s) => (
              <option key={s} value={s}>
                {s === "All" ? "All stores" : s}
              </option>
            ))}
          </select>

          <button
            disabled={busy || totalSystemBoxes === 0}
            onClick={() => onRunAction("match-next")}
            title={
              totalSystemBoxes === 0
                ? "No boxes to send"
                : "Send the most urgent unsold box to a nearby shelter"
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-purple-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <HeartHandshake className="h-3.5 w-3.5" />
            Send urgent boxes to shelters
          </button>
        </div>
      </section>

      {/* 3 Simple Metrics */}
      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Money earned"
          value={`PKR ${Math.round(storeRevenue).toLocaleString()}`}
          highlight="emerald"
        />
        <MetricCard label="Boxes for sale" value={storeBoxesLive} />
        <MetricCard label="Waiting for pickup" value={counterQueue.length} highlight="amber" />
      </section>

      {/* Focused Single-Panel Switcher */}
      <div className="inline-flex rounded-full bg-white p-1.5 shadow-sm">
        <button
          type="button"
          onClick={() => setPanel("counter")}
          className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
            panel === "counter"
              ? "bg-[#07261d] text-white"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Ticket className="h-3.5 w-3.5" />
          Orders to hand over ({counterQueue.length})
        </button>
        <button
          type="button"
          onClick={() => setPanel("publish")}
          className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
            panel === "publish"
              ? "bg-[#07261d] text-white"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <PlusCircle className="h-3.5 w-3.5" />
          Add a box
        </button>
      </div>

      {panel === "counter" ? (
        <CounterQueuePanel
          queue={counterQueue}
          foodMap={foodMap}
          busy={busy}
          onMarkOrder={(orderId, outcome, notes) =>
            onRunAction("mark-order", { orderId, outcome, notes })
          }
        />
      ) : (
        <PublishBoxForm
          defaultStore={defaultStore}
          defaultArea={defaultArea}
          busy={busy}
          onPublish={async (payload) => {
            await onRunAction("add-food", payload);
            setPanel("counter");
          }}
        />
      )}
    </div>
  );
}
