"use client";

import React from "react";
import { AlertTriangle, Play, RotateCcw, Sparkles, Zap } from "lucide-react";
import type { OptimizationMode } from "@/lib/api";

interface OrderPlannerPanelProps {
  fabricType: string;
  quantityMeters: number;
  deadlineHours: number;
  mode: OptimizationMode;
  peakTariff: boolean;
  prompt: string;
  busy: boolean;
  onChangeFabric: (val: string) => void;
  onChangeQuantity: (val: number) => void;
  onChangeDeadline: (val: number) => void;
  onChangeMode: (val: OptimizationMode) => void;
  onChangePeakTariff: (val: boolean) => void;
  onChangePrompt: (val: string) => void;
  onRunCompare: () => void;
  onRunAgentPlan: () => void;
  onSimulateW2Breakdown: () => void;
  onResetFactory: () => void;
}

const FABRIC_OPTIONS = [
  {
    value: "Export Cotton",
    rule: "All spinning, weaving, dyeing, and finishing units compatible.",
  },
  {
    value: "Indigo Denim",
    rule: "Coarse/high-tension weave: Air-Jet Loom W1 excluded (warp-breakage risk).",
  },
  {
    value: "Polyester Blend",
    rule: "Synthetic filament: Requires Heat-Set Stenter F1/DF1; F2, S2 & D3 excluded.",
  },
  {
    value: "Organic Linen",
    rule: "Eco-certified fiber: Heavy chemical Vat Dyeing D3 excluded.",
  },
];

export function OrderPlannerPanel({
  fabricType,
  quantityMeters,
  deadlineHours,
  mode,
  peakTariff,
  prompt,
  busy,
  onChangeFabric,
  onChangeQuantity,
  onChangeDeadline,
  onChangeMode,
  onChangePeakTariff,
  onChangePrompt,
  onRunCompare,
  onRunAgentPlan,
  onSimulateW2Breakdown,
  onResetFactory,
}: OrderPlannerPanelProps) {
  const activeRule =
    FABRIC_OPTIONS.find((f) => f.value === fabricType)?.rule ||
    FABRIC_OPTIONS[0].rule;

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Custom Batch Planner &amp; Fault Test
          </h2>
          <p className="text-[11px] text-slate-500">
            Pick fabric, meters, and priority — or test a sudden machine breakdown anytime.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangePeakTariff(!peakTariff)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              peakTariff
                ? "border-orange-300 bg-orange-50 text-[#9A3412]"
                : "border-stone-200 bg-[#FAF9F7] text-slate-600 hover:border-stone-300"
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {peakTariff ? "Peak Electricity Rate (ON)" : "Normal Electricity Rate"}
          </button>
          <button
            type="button"
            onClick={onResetFactory}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF9F7] px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-100 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Mill
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-medium text-slate-600">
          Fabric Grade
          <select
            value={FABRIC_OPTIONS.some((f) => f.value === fabricType) ? fabricType : "Export Cotton"}
            onChange={(e) => onChangeFabric(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-2.5 py-2 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none"
          >
            {FABRIC_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.value}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          Batch Size (Meters)
          <input
            type="number"
            min={100}
            step={500}
            value={quantityMeters}
            onChange={(e) => onChangeQuantity(Number(e.target.value) || 1000)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-2.5 py-2 font-mono text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none"
          />
        </label>
        <label className="text-xs font-medium text-slate-600">
          Buyer Cutoff (Hours)
          <input
            type="number"
            min={1}
            step={1}
            value={deadlineHours}
            onChange={(e) => onChangeDeadline(Number(e.target.value) || 24)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-2.5 py-2 font-mono text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none"
          />
        </label>
        <label className="text-xs font-medium text-slate-600">
          Planning Priority
          <select
            value={mode}
            onChange={(e) => onChangeMode(e.target.value as OptimizationMode)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-2.5 py-2 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none"
          >
            <option value="balanced">Best Balance (Time + Cost)</option>
            <option value="fastest">Fastest Delivery</option>
            <option value="cheapest">Lowest Operating Cost</option>
          </select>
        </label>
      </div>

      <div className="mt-2.5 rounded-lg border border-stone-200 bg-[#FAF9F7] px-3 py-1.5 text-[11px] text-slate-600">
        <span className="font-mono font-bold text-[#C2410C]">MILL RULE:</span> {activeRule}
      </div>

      <div className="mt-3">
        <label className="text-xs font-medium text-slate-600">
          Shift Note for AI Assistant
          <input
            type="text"
            value={prompt}
            onChange={(e) => onChangePrompt(e.target.value)}
            placeholder="e.g. Route 5,000m cotton fabric due in 3 days with lowest balanced cost"
            className="mt-1 w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none"
          />
        </label>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
        <button
          type="button"
          onClick={onRunAgentPlan}
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#C2410C] px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#9A3412] disabled:opacity-50 sm:w-auto"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Plan Best Route with AI
        </button>

        <button
          type="button"
          onClick={onRunCompare}
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-stone-50 disabled:opacity-50 sm:w-auto"
        >
          <Play className="h-3.5 w-3.5" />
          Compare 4 Strategies
        </button>

        <button
          type="button"
          onClick={onSimulateW2Breakdown}
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50 sm:w-auto"
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          Simulate Loom W2 Breakdown
        </button>
      </div>
    </div>
  );
}
