"use client";

import { useState } from "react";
import type {
  FoodRecord,
  FoodRequest,
  OrderRecord,
  OrganizationRecord,
} from "@/lib/types";
import { HeartHandshake, PackageCheck, TrendingUp } from "lucide-react";

interface Props {
  organizations: OrganizationRecord[];
  pendingRequests: FoodRequest[];
  activeDispatches: OrderRecord[];
  availableBoxCount: number;
  isNgo: boolean;
  foodMap: Map<number, FoodRecord>;
  orgMap: Map<number, OrganizationRecord>;
  busy: boolean;
  onRunAction: (action: string, payload?: Record<string, string | number>) => Promise<void>;
}

export function ShelterDispatchPanel({
  organizations,
  pendingRequests,
  activeDispatches,
  availableBoxCount,
  isNgo,
  foodMap,
  orgMap,
  busy,
  onRunAction,
}: Props) {
  const [reqOrgId, setReqOrgId] = useState("");
  const [reqCategory, setReqCategory] = useState("Any");
  const [reqQuantity, setReqQuantity] = useState("4");

  const activeOrgId =
    reqOrgId || (organizations[0]?.orgId ? String(organizations[0].orgId) : "");

  return (
    <section className="space-y-4 rounded-[28px] bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <HeartHandshake className="h-5 w-5 text-purple-600" />
            Send food to shelters
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Unsold boxes are sent to the nearest shelter, most urgent first.
          </p>
        </div>
        <button
          disabled={busy || availableBoxCount === 0}
          onClick={() => onRunAction("match-round")}
          title={
            availableBoxCount === 0
              ? "No unsold boxes"
              : "Send unsold boxes to shelters"
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <TrendingUp className="h-3.5 w-3.5" />
          Send all boxes
        </button>
      </div>

      {activeDispatches.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold text-purple-700">
            On the way ({activeDispatches.length})
          </div>
          {activeDispatches.map((ord) => (
            <div
              key={ord.orderId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-purple-200 bg-purple-50/50 p-3 text-xs"
            >
              <div>
                <div className="font-bold text-slate-900">
                  {foodMap.get(ord.foodId)?.name} → {orgMap.get(ord.orgId)?.name}
                </div>
                <div className="text-slate-500">
                  {ord.portions} boxes · Pass {ord.pickupCode}
                </div>
              </div>
              {isNgo && <div className="flex gap-1.5">
                <button
                  disabled={busy}
                  onClick={() =>
                    onRunAction("mark-order", {
                      orderId: ord.orderId,
                      outcome: "delivered",
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-[#07261d] px-2.5 py-1.5 font-bold text-white"
                >
                  <PackageCheck className="h-3 w-3" /> Delivered
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    onRunAction("mark-order", {
                      orderId: ord.orderId,
                      outcome: "failed",
                    })
                  }
                  className="rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 font-bold text-amber-800"
                >
                  Send elsewhere
                </button>
              </div>}
            </div>
          ))}
        </div>
      )}

      <div>
        <div className="text-xs font-bold text-slate-700">
          Waiting requests ({pendingRequests.length})
        </div>
        <div className="mt-2 space-y-2">
          {pendingRequests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-[#f9faf8] p-4 text-center text-xs text-slate-500">
              No waiting requests.
            </div>
          ) : (
            pendingRequests.map((req, idx) => (
              <div
                key={req.requestId}
                className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-[#f9faf8] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="mr-2 font-mono font-bold text-purple-600">
                    #{idx + 1}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {orgMap.get(req.orgId)?.name || `Partner #${req.orgId}`}
                  </span>
                </div>
                <span className="text-slate-500">
                  {req.categoryNeeded} · {req.quantityNeeded} boxes
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {isNgo && <form
        className="grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!activeOrgId) return;
          await onRunAction("add-request", {
            orgId: Number(activeOrgId),
            categoryNeeded: reqCategory,
            quantityNeeded: Number(reqQuantity),
          });
        }}
      >
        <select
          value={activeOrgId}
          onChange={(e) => setReqOrgId(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 sm:col-span-2"
        >
          {organizations.map((o) => (
            <option key={o.orgId} value={o.orgId}>
              {o.name} ({o.area})
            </option>
          ))}
        </select>
        <input
          required
          type="number"
          min={1}
          value={reqQuantity}
          onChange={(e) => setReqQuantity(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
        />
        <select
          value={reqCategory}
          onChange={(e) => setReqCategory(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 sm:col-span-2"
        >
          <option value="Any">Any food</option>
          <option>Cooked Meals</option>
          <option>Bakery</option>
          <option>Produce</option>
          <option>Dairy</option>
        </select>
        <button
          disabled={busy || organizations.length === 0}
          type="submit"
          className="rounded-xl bg-[#07261d] px-3 py-2 text-xs font-bold text-white hover:bg-emerald-900"
        >
          Request food
        </button>
      </form>}
    </section>
  );
}
