"use client";

import type { FoodRecord, OrderRecord } from "@/lib/types";
import { PackageCheck, RotateCcw } from "lucide-react";

interface Props {
  queue: OrderRecord[];
  foodMap: Map<number, FoodRecord>;
  busy: boolean;
  onMarkOrder: (orderId: number, outcome: "delivered" | "failed", notes: string) => Promise<void>;
}

export function CounterQueuePanel({ queue, foodMap, busy, onMarkOrder }: Props) {
  return (
    <section className="rounded-[28px] bg-white p-6 shadow-sm">
      <h3 className="text-base font-extrabold text-slate-900">
        Orders to hand over ({queue.length})
      </h3>
      <p className="mt-1 text-xs text-slate-500">
        Check the customer&apos;s code, then tap Handed over. If they never come, tap No-show.
      </p>

      <div className="mt-4 space-y-3">
        {queue.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-[#f9faf8] p-10 text-center text-xs text-slate-500">
            No orders waiting right now.
          </div>
        ) : (
          queue.map((ord) => {
            const f = foodMap.get(ord.foodId);
            return (
              <div
                key={ord.orderId}
                className="rounded-2xl border border-slate-200 bg-[#f9faf8] p-4 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">
                      {f ? f.name : `Meal #${ord.foodId}`}
                    </div>
                    <div className="mt-0.5 text-slate-500">
                      {ord.customerName} · {ord.portions} box(es) · PKR{" "}
                      {Math.round(ord.totalPaidPrice).toLocaleString()}
                    </div>
                  </div>
                  <span className="rounded-xl bg-[#07261d] px-2.5 py-1 font-mono font-bold text-emerald-300">
                    {ord.pickupCode}
                  </span>
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    disabled={busy}
                    onClick={() =>
                      onMarkOrder(
                        ord.orderId,
                        "delivered",
                        `Counter verified ${ord.pickupCode}`
                      )
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#07261d] px-3 py-2 font-bold text-white hover:bg-emerald-900"
                  >
                    <PackageCheck className="h-3.5 w-3.5" />
                    Handed over
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      onMarkOrder(
                        ord.orderId,
                        "failed",
                        `No-show for ${ord.pickupCode}`
                      )
                    }
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 font-bold text-amber-800 hover:bg-amber-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    No-show
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
