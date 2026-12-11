"use client";

import React, { useState } from "react";
import { pkr } from "@/lib/money";
import { AlertTriangle, CheckCircle2, ClipboardList, Plus, StepForward } from "lucide-react";
import type { OptimizationMode, WorkOrderItem } from "@/lib/api";

interface WorkOrdersPanelProps {
  orders: WorkOrderItem[];
  activeOrderId: number | null;
  busy: boolean;
  onSelectOrder: (order: WorkOrderItem) => void;
  onCreateOrder: (payload: {
    client_name: string;
    fabric_type: string;
    fabric_gsm?: number;
    color_shade?: string;
    quantity_meters: number;
    deadline_hours: number;
    mode: OptimizationMode;
    peak_tariff: boolean;
  }) => void;
  onAdvanceOrder: (orderId: number) => void;
  onRecoverOrder: (orderId: number) => void;
}

export function WorkOrdersPanel({
  orders,
  activeOrderId,
  busy,
  onSelectOrder,
  onCreateOrder,
  onAdvanceOrder,
  onRecoverOrder,
}: WorkOrdersPanelProps) {
  const [showNew, setShowNew] = useState(false);
  const [clientName, setClientName] = useState("Zara Home Export");
  const [fabricType, setFabricType] = useState("Export Cotton");
  const [fabricGsm, setFabricGsm] = useState(190);
  const [colorShade, setColorShade] = useState("Optical White");
  const [qty, setQty] = useState(5000);
  const [deadline, setDeadline] = useState(44);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateOrder({
      client_name: clientName,
      fabric_type: fabricType,
      fabric_gsm: fabricGsm,
      color_shade: colorShade,
      quantity_meters: qty,
      deadline_hours: deadline,
      mode: "balanced",
      peak_tariff: false,
    });
    setShowNew(false);
  };

  return (
    <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-[#C2410C]" />
          <h2 className="text-base font-semibold text-slate-900">
            Customer orders
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg bg-[#C2410C] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#9A3412]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add order
        </button>
      </div>

      {showNew && (
        <form
          onSubmit={handleSubmit}
          className="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-[#FAF9F7] p-3.5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <label className="text-[11px] font-medium text-slate-600">
            Buyer / Customer Name
            <input
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Sapphire Export"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#C2410C] focus:outline-none"
            />
          </label>
          <label className="text-[11px] font-medium text-slate-600">
            Fabric Grade
            <select
              value={fabricType}
              onChange={(e) => setFabricType(e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#C2410C] focus:outline-none"
            >
              <option value="Export Cotton">Export Cotton</option>
              <option value="Indigo Denim">Indigo Denim</option>
              <option value="Polyester Blend">Polyester Blend</option>
              <option value="Organic Linen">Organic Linen</option>
            </select>
          </label>
          <label className="text-[11px] font-medium text-slate-600">
            Fabric Weight (GSM)
            <input
              type="number"
              min={80}
              max={550}
              step={10}
              value={fabricGsm}
              onChange={(e) => setFabricGsm(Number(e.target.value) || 180)}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-[#C2410C] focus:outline-none"
            />
          </label>
          <label className="text-[11px] font-medium text-slate-600">
            Color Shade / Dye Spec
            <input
              type="text"
              required
              value={colorShade}
              onChange={(e) => setColorShade(e.target.value)}
              placeholder="e.g. Optical White"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#C2410C] focus:outline-none"
            />
          </label>
          <label className="text-[11px] font-medium text-slate-600">
            Order Quantity (Meters)
            <input
              type="number"
              min={500}
              step={500}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value) || 5000)}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-[#C2410C] focus:outline-none"
            />
          </label>
          <label className="text-[11px] font-medium text-slate-600">
            Ship Deadline (Hours)
            <input
              type="number"
              min={10}
              value={deadline}
              onChange={(e) => setDeadline(Number(e.target.value) || 44)}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-[#C2410C] focus:outline-none"
            />
          </label>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              Assign Best Machines &amp; Save Order
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {orders.slice(0, 6).map((ord) => {
          const isSelected = activeOrderId === ord.id;
          const isDone = ord.status === "completed";
          const currentNode = ord.assigned_path[ord.current_step_index] || "START";
          const nextNode = ord.assigned_path[ord.current_step_index + 1] || "END";

          return (
            <div
              key={ord.id}
              onClick={() => onSelectOrder(ord)}
              className={`cursor-pointer rounded-xl border p-3.5 transition duration-200 ${
                isSelected
                  ? "border-[#C2410C] bg-orange-50/40 ring-1 ring-[#C2410C]"
                  : "border-stone-200 bg-[#FAF9F7] hover:-translate-y-0.5 hover:border-stone-300 hover:bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {ord.order_code}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        ord.status === "recovered"
                          ? "bg-orange-100 text-[#9A3412]"
                          : ord.status === "completed"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {ord.status === "in_progress"
                        ? "Running"
                        : ord.status === "planned"
                        ? "Scheduled"
                        : ord.status === "recovered"
                        ? "Rerouted"
                        : "Dispatched"}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-slate-800">
                    {ord.client_name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {ord.fabric_type} · {ord.fabric_gsm || 180} GSM · {ord.quantity_meters.toLocaleString()}m · Cutoff{" "}
                    {ord.deadline_hours}h
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-slate-500">
                    Shade: {ord.color_shade || "Optical White"} · {ord.dye_lot_code || "LOT-26-101"}
                  </div>
                </div>
                <div className="shrink-0 whitespace-nowrap text-right font-mono text-[11px] font-semibold text-slate-800">
                  <div>{ord.total_time_hrs.toFixed(1)}h</div>
                  <div className="text-[#C2410C]">{pkr(ord.total_cost_usd)}</div>
                  <div className="text-[10px] text-slate-500">
                    {ord.total_energy_kwh.toFixed(0)} kWh
                  </div>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1 font-mono text-[10px]">
                {ord.assigned_path.map((node, idx) => (
                  <span
                    key={`${ord.id}-${idx}-${node}`}
                    className={`rounded px-1.5 py-0.5 ${
                      idx < ord.current_step_index
                        ? "bg-emerald-100 font-semibold text-emerald-800"
                        : idx === ord.current_step_index
                        ? "bg-slate-900 font-bold text-white"
                        : "bg-stone-200/70 text-slate-600"
                    }`}
                  >
                    {node}
                  </span>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-2.5">
                <span className="text-[11px] text-slate-500">
                  At <strong className="font-mono text-slate-900">{currentNode}</strong>
                  {!isDone && ` → Next: ${nextNode}`}
                </span>
                {!isDone ? (
                  <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onAdvanceOrder(ord.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-800 hover:bg-stone-100 disabled:opacity-50"
                    >
                      <StepForward className="h-3 w-3" />
                      Advance
                    </button>
                    {nextNode !== "END" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onRecoverOrder(ord.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        Fail {nextNode}
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Dispatched
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

