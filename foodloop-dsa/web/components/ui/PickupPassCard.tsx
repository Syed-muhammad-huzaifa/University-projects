"use client";

import { useState } from "react";
import type { FoodRecord, OrderRecord } from "@/lib/types";
import { Clock, Copy, MapPin, RotateCcw } from "lucide-react";

interface Props {
  order: OrderRecord;
  food?: FoodRecord;
  orgName?: string;
  busy: boolean;
  onMarkNoShow: (orderId: number, notes: string) => Promise<void>;
}

/**
 * Apple Wallet / Boarding-Pass style digital pickup ticket.
 */
export function PickupPassCard({
  order,
  food,
  orgName,
  busy,
  onMarkNoShow,
}: Props) {
  const [copied, setCopied] = useState(false);
  const isNgo = order.orgId > 0;
  const saved = Math.max(0, order.totalOriginalPrice - order.totalPaidPrice);

  return (
    <div className="overflow-hidden rounded-[28px] bg-[#07261d] text-white shadow-lg shadow-emerald-950/15">
      {/* Top Dark-Forest Pass Header */}
      <div className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <span className="inline-block rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
            {isNgo ? "Shelter delivery" : "Pickup code"}
          </span>
          <h3 className="mt-2 truncate text-lg font-extrabold text-white">
            {food ? food.name : `Meal #${order.foodId}`}
          </h3>
          {food && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-emerald-100/80">
              <MapPin className="h-3.5 w-3.5 text-emerald-300" />
              {food.donor} · {food.area}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(order.pickupCode).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="shrink-0 rounded-2xl bg-white px-3.5 py-2 text-center text-[#07261d] shadow-sm transition hover:bg-emerald-100"
          title="Copy code"
        >
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            Code <Copy className="h-2.5 w-2.5" />
          </div>
          <div className="font-mono text-sm font-extrabold">
            {copied ? "Copied!" : order.pickupCode}
          </div>
        </button>
      </div>

      {/* Ticket Tear-Off Body */}
      <div className="relative rounded-t-3xl bg-white p-5 text-slate-900">
        <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
          <div>
            <div className="text-[11px] text-slate-400">
              {isNgo ? "Shelter" : "Guest"}
            </div>
            <div className="truncate font-bold text-slate-900">
              {orgName || order.customerName}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Quantity</div>
            <div className="font-bold text-slate-900">
              {order.portions} {order.portions === 1 ? "box" : "boxes"}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">
              {isNgo ? "Value" : "Total / Saved"}
            </div>
            <div className="font-bold text-[#07261d]">
              {isNgo
                ? "Free"
                : `PKR ${Math.round(order.totalPaidPrice)} (-${Math.round(saved)})`}
            </div>
          </div>
        </div>

        {food && (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-600" />
              Collect within {food.expiryHoursLeft.toFixed(1)}h
            </span>
            <span className="font-mono text-[11px] text-amber-700">Show this code at the counter</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            disabled={busy}
            onClick={() =>
              onMarkNoShow(
                order.orderId,
                `Reservation ${order.pickupCode} cancelled by shopper`
              )
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-amber-100 hover:text-amber-900 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Cancel reservation
          </button>
        </div>
      </div>
    </div>
  );
}
