"use client";

import { useState } from "react";
import type { FoodRecord, FoodRequest, OrderRecord, OrganizationRecord } from "@/lib/types";
import { PackageCheck } from "lucide-react";

interface Props {
  myOrg?: OrganizationRecord;
  requests: FoodRequest[];
  onTheWay: OrderRecord[];
  availableBoxCount: number;
  foodMap: Map<number, FoodRecord>;
  busy: boolean;
  onRunAction: (action: string, payload?: Record<string, string | number>) => Promise<void>;
}

export function ShelterDispatchPanel({
  myOrg,
  requests,
  onTheWay,
  availableBoxCount,
  foodMap,
  busy,
  onRunAction,
}: Props) {
  const [category, setCategory] = useState("Any");
  const [quantity, setQuantity] = useState("4");

  return (
    <div className="space-y-6">
      {/* Step 1 */}
      <section className="rounded-[28px] bg-white p-6 shadow-sm">
        <h3 className="text-base font-extrabold text-slate-900">1. Ask for food</h3>
        {myOrg ? (
          <form
            className="mt-3 grid gap-2 sm:grid-cols-[1fr_120px_auto]"
            onSubmit={async (e) => {
              e.preventDefault();
              await onRunAction("add-request", {
                categoryNeeded: category,
                quantityNeeded: Number(quantity),
              });
            }}
          >
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Type of food"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900"
            >
              <option value="Any">Any food</option>
              <option>Cooked Meals</option>
              <option>Bakery</option>
              <option>Produce</option>
              <option>Dairy</option>
            </select>
            <input
              required
              type="number"
              min={1}
              max={500}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              aria-label="Number of boxes"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900"
            />
            <button
              disabled={busy}
              type="submit"
              className="rounded-xl bg-[#07261d] px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              Request
            </button>
          </form>
        ) : (
          <p className="mt-2 text-xs text-slate-500">This shelter is not registered yet.</p>
        )}

        <div className="mt-4 space-y-2">
          {requests.length === 0 ? (
            <p className="rounded-2xl bg-[#f9faf8] p-4 text-center text-xs text-slate-500">
              No waiting requests.
            </p>
          ) : (
            requests.map((req) => (
              <div
                key={req.requestId}
                className="flex items-center justify-between rounded-2xl bg-[#f9faf8] px-4 py-2.5 text-xs"
              >
                <span className="font-semibold text-slate-900">
                  {req.categoryNeeded === "Any" ? "Any food" : req.categoryNeeded}
                </span>
                <span className="text-slate-500">{req.quantityNeeded} boxes · waiting</span>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Step 2 */}
      <section className="rounded-[28px] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">2. Get unsold boxes</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Boxes that stores could not sell are given to the shelters that asked.
            </p>
          </div>
          <button
            disabled={busy || availableBoxCount === 0}
            onClick={() => onRunAction("match-round")}
            className="rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Get boxes now
          </button>
        </div>
      </section>

      {/* Step 3 */}
      <section className="rounded-[28px] bg-white p-6 shadow-sm">
        <h3 className="text-base font-extrabold text-slate-900">
          3. Confirm arrival ({onTheWay.length})
        </h3>
        <div className="mt-3 space-y-2">
          {onTheWay.length === 0 ? (
            <p className="rounded-2xl bg-[#f9faf8] p-4 text-center text-xs text-slate-500">
              Nothing on the way.
            </p>
          ) : (
            onTheWay.map((ord) => (
              <div
                key={ord.orderId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-purple-200 bg-purple-50/50 p-3 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">
                    {foodMap.get(ord.foodId)?.name ?? "Food box"}
                  </div>
                  <div className="text-slate-500">
                    {ord.portions} boxes from {foodMap.get(ord.foodId)?.donor ?? "a store"}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    disabled={busy}
                    onClick={() =>
                      onRunAction("mark-order", { orderId: ord.orderId, outcome: "delivered" })
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-[#07261d] px-3 py-1.5 font-bold text-white"
                  >
                    <PackageCheck className="h-3 w-3" /> Received
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      onRunAction("mark-order", { orderId: ord.orderId, outcome: "failed" })
                    }
                    className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 font-bold text-amber-800"
                  >
                    Not received
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
