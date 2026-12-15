"use client";

import { useState } from "react";
import type { FoodRecord, FoodRequest, OrderRecord, OrganizationRecord } from "@/lib/types";
import { HeartHandshake, Package, PlusCircle, Store, Ticket } from "lucide-react";
import { MetricCard } from "@/components/ui/MetricCard";
import { PublishBoxForm } from "./portal/PublishBoxForm";
import { CounterQueuePanel } from "./portal/CounterQueuePanel";

interface Props {
  foods: FoodRecord[];
  orders: OrderRecord[];
  organizations: OrganizationRecord[];
  pendingRequests: FoodRequest[];
  defaultStore?: string;
  defaultArea?: string;
  busy: boolean;
  onRunAction: (action: string, payload?: Record<string, string | number>) => Promise<void>;
}

export function PartnerPortalView({
  foods,
  orders,
  organizations,
  pendingRequests,
  defaultStore,
  defaultArea,
  busy,
  onRunAction,
}: Props) {
  const store = defaultStore || "";
  const [panel, setPanel] = useState<"counter" | "boxes" | "publish" | "shelters">("boxes");

  const foodMap = new Map(foods.map((f) => [f.foodId, f]));

  const isOwn = (foodId: number) =>
    foodMap.get(foodId)?.donor.toLowerCase() === store.toLowerCase();
  const storeFoods = foods.filter((f) => f.donor.toLowerCase() === store.toLowerCase());
  const counterQueue = orders.filter(
    (o) => o.status === "Assigned" && o.orgId <= 0 && isOwn(o.foodId)
  );

  const storeRevenue = orders.reduce((sum, o) => {
    if (o.status !== "Delivered" || o.orgId > 0 || !isOwn(o.foodId)) return sum;
    return sum + o.totalPaidPrice;
  }, 0);
  const sentToShelters = orders.filter((o) => o.orgId > 0 && isOwn(o.foodId)).reverse();
  const orgName = new Map(organizations.map((o) => [o.orgId, o.name]));
  const unsoldBoxes = foods.reduce(
    (sum, f) => (f.status === "Pending" || f.status === "Failed" ? sum + f.quantity : sum),
    0
  );
  const storeBoxesLive = storeFoods.reduce(
    (sum, f) =>
      f.status === "Pending" || f.status === "Failed" ? sum + f.quantity : sum,
    0
  );

  return (
    <div className="space-y-6">
      
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#07261d]">{store || "My Store"}</h2>
            <p className="text-xs text-slate-500">
              Add boxes. Hand them over when shoppers arrive.
            </p>
          </div>
        </div>

      </section>

      
      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Money earned"
          value={`PKR ${Math.round(storeRevenue).toLocaleString()}`}
          highlight="emerald"
        />
        <MetricCard label="Boxes for sale" value={storeBoxesLive} />
        <MetricCard label="Waiting for pickup" value={counterQueue.length} highlight="amber" />
      </section>

      
      <div className="inline-flex flex-wrap rounded-full bg-white p-1.5 shadow-sm">
        <button
          type="button"
          onClick={() => setPanel("boxes")}
          className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
            panel === "boxes"
              ? "bg-[#07261d] text-white"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Package className="h-3.5 w-3.5" />
          My boxes
        </button>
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
        <button
          type="button"
          onClick={() => setPanel("shelters")}
          className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
            panel === "shelters"
              ? "bg-[#07261d] text-white"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <HeartHandshake className="h-3.5 w-3.5" />
          Shelter requests ({pendingRequests.length})
        </button>
      </div>

      {panel === "boxes" ? (
        <section className="rounded-[28px] bg-white p-6 shadow-sm">
          <h3 className="text-lg font-extrabold text-[#07261d]">My boxes</h3>
          {storeFoods.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
              No boxes yet. Use &quot;Add a box&quot; to publish one.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-4">Box</th>
                    <th className="py-2 pr-4">Left</th>
                    <th className="py-2 pr-4">Price</th>
                    <th className="py-2 pr-4">Time left</th>
                  </tr>
                </thead>
                <tbody>
                  {[...storeFoods]
                    .sort((a, b) => a.expiryHoursLeft - b.expiryHoursLeft)
                    .map((f) => (
                      <tr key={f.foodId} className="border-b border-slate-50">
                        <td className="py-3 pr-4 font-bold text-[#07261d]">
                          {f.name}
                          <div className="text-xs font-normal text-slate-500">{f.category}</div>
                        </td>
                        <td className="py-3 pr-4">{f.quantity}</td>
                        <td className="py-3 pr-4">PKR {Math.round(f.discountedPrice)}</td>
                        <td className="py-3 pr-4">{f.expiryHoursLeft.toFixed(1)} h</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : panel === "shelters" ? (
        <section className="rounded-[28px] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-[#07261d]">Shelter requests</h3>
              <p className="mt-1 text-xs text-slate-500">
                Shelters waiting for food. The first one in line is served first.
              </p>
            </div>
            <button
              disabled={busy || pendingRequests.length === 0 || unsoldBoxes === 0}
              onClick={() => onRunAction("match-next")}
              className="rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Send the most urgent box
            </button>
          </div>
          {sentToShelters.length > 0 && (
            <div className="mt-5">
              <div className="text-xs font-bold text-slate-700">Your boxes sent to shelters</div>
              <div className="mt-2 space-y-2">
                {sentToShelters.map((o) => (
                  <div
                    key={o.orderId}
                    className="flex items-center justify-between rounded-2xl border border-purple-200 bg-purple-50/50 px-4 py-3 text-xs"
                  >
                    <span className="font-semibold text-slate-900">
                      {foodMap.get(o.foodId)?.name} → {orgName.get(o.orgId) ?? "Shelter"}
                    </span>
                    <span className="font-bold text-purple-700">
                      {o.status === "Assigned"
                        ? "On the way"
                        : o.status === "Delivered"
                          ? "Received"
                          : "Not received"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="mt-5 text-xs font-bold text-slate-700">Waiting requests</div>
          <div className="mt-2 space-y-2">
            {pendingRequests.length === 0 ? (
              <p className="rounded-2xl bg-[#f9faf8] p-6 text-center text-xs text-slate-500">
                No shelter is waiting right now.
              </p>
            ) : (
              pendingRequests.map((req, i) => (
                <div
                  key={req.requestId}
                  className="flex items-center justify-between rounded-2xl bg-[#f9faf8] px-4 py-3 text-xs"
                >
                  <span>
                    <span className="mr-2 font-mono font-bold text-purple-600">#{i + 1}</span>
                    <span className="font-semibold text-slate-900">
                      {orgName.get(req.orgId) ?? "Shelter"}
                    </span>
                  </span>
                  <span className="text-slate-500">
                    {req.categoryNeeded === "Any" ? "Any food" : req.categoryNeeded} ·{" "}
                    {req.quantityNeeded} boxes
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      ) : panel === "counter" ? (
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
          defaultArea={defaultArea}
          busy={busy}
          onPublish={async (payload) => {
            await onRunAction("add-food", payload);
            setPanel("boxes");
          }}
        />
      )}
    </div>
  );
}
