"use client";

import { useState } from "react";
import type {
  DeliveryHistoryEntry,
  FoodRecord,
  OrderRecord,
  OrganizationRecord,
} from "@/lib/types";
import { CheckCircle2, Ticket, XCircle } from "lucide-react";
import { PickupPassCard } from "@/components/ui/PickupPassCard";

interface Props {
  foods: FoodRecord[];
  orders: OrderRecord[];
  organizations: OrganizationRecord[];
  history: DeliveryHistoryEntry[];
  busy: boolean;
  onMarkOrder: (orderId: number, outcome: "delivered" | "failed", notes?: string) => Promise<void>;
}

export function OrdersView({
  foods,
  orders,
  organizations,
  history,
  busy,
  onMarkOrder,
}: Props) {
  const [logTab, setLogTab] = useState<"completed" | "activity">("completed");
  const foodMap = new Map(foods.map((f) => [f.foodId, f]));
  const orgMap = new Map(organizations.map((o) => [o.orgId, o]));

  const activeOrders = orders.filter((o) => o.status === "Assigned");
  const pastOrders = [...orders].filter((o) => o.status !== "Assigned").reverse();

  return (
    <div className="space-y-6">
      {/* Active Digital Pickup Passes */}
      <section className="rounded-[28px] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#07261d]">
              <Ticket className="h-5 w-5 text-emerald-600" />
              My pickup codes
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Show this pass at the restaurant counter. The store confirms your pickup.
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            {activeOrders.length} active
          </span>
        </div>

        {activeOrders.length === 0 ? (
          <div className="mt-5 rounded-2xl bg-[#f8f9f6] p-10 text-center text-xs text-slate-500">
            Nothing reserved yet. Go to <strong>Browse Deals</strong> and reserve a box.
          </div>
        ) : (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {activeOrders.map((ord) => (
              <PickupPassCard
                key={ord.orderId}
                order={ord}
                food={foodMap.get(ord.foodId)}
                orgName={ord.orgId > 0 ? orgMap.get(ord.orgId)?.name : undefined}
                busy={busy}
                onMarkNoShow={(id, notes) => onMarkOrder(id, "failed", notes)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Single Clean History Panel with Toggle */}
      <section className="rounded-[28px] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-slate-900">Past orders</h3>
          <div className="inline-flex rounded-full bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setLogTab("completed")}
              className={`rounded-full px-3.5 py-1.5 transition ${
                logTab === "completed"
                  ? "bg-[#07261d] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Orders ({pastOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setLogTab("activity")}
              className={`rounded-full px-3.5 py-1.5 transition ${
                logTab === "activity"
                  ? "bg-[#07261d] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Activity ({history.length})
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {logTab === "completed" ? (
            pastOrders.length === 0 ? (
              <div className="rounded-2xl bg-[#f8f9f6] p-8 text-center text-xs text-slate-500">
                Collected and cancelled orders will show here.
              </div>
            ) : (
              pastOrders.map((ord) => {
                const f = foodMap.get(ord.foodId);
                return (
                  <div
                    key={ord.orderId}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-[#f8f9f6] px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {f ? f.name : `Meal #${ord.foodId}`} ·{" "}
                        <span className="font-mono text-slate-500">{ord.pickupCode}</span>
                      </div>
                      <div className="text-slate-500">
                        {ord.customerName} · {ord.portions} box(es) ·{" "}
                        {ord.orgId > 0
                          ? "Shelter Donation"
                          : `PKR ${Math.round(ord.totalPaidPrice)}`}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        ord.status === "Delivered"
                          ? "bg-emerald-100 text-emerald-800"
                          : ord.status === "Failed"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {ord.status === "Delivered" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {ord.status === "Delivered"
                        ? "Collected"
                        : ord.status === "Failed"
                          ? "Cancelled"
                          : "Expired"}
                    </span>
                  </div>
                );
              })
            )
          ) : history.length === 0 ? (
            <div className="rounded-2xl bg-[#f8f9f6] p-8 text-center text-xs text-slate-500">
              Activity will show here.
            </div>
          ) : (
            [...history].reverse().map((h) => (
              <div
                key={h.historyId}
                className="flex items-start justify-between gap-3 rounded-2xl bg-[#f8f9f6] px-4 py-3 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">
                    {foodMap.get(h.foodId)?.name || `Listing #${h.foodId}`}
                  </div>
                  <p className="mt-0.5 text-slate-600">{h.notes}</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400">
                  +{h.timestampHour.toFixed(1)}h
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
