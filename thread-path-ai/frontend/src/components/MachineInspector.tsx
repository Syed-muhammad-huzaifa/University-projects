"use client";

import React, { useEffect, useState } from "react";
import { pkr } from "@/lib/money";
import { AlertTriangle, CheckCircle2, Sliders, X } from "lucide-react";
import type { Machine } from "@/lib/api";

interface MachineInspectorProps {
  machine: Machine | null;
  busy: boolean;
  onClose: () => void;
  onApplyQueue: (machineId: string, queueWaitHrs: number) => void;
  onTriggerBreakdown: (machineId: string) => void;
  onRestoreMachine: (machineId: string) => void;
}

export function MachineInspector({
  machine,
  busy,
  onClose,
  onApplyQueue,
  onTriggerBreakdown,
  onRestoreMachine,
}: MachineInspectorProps) {
  const [queueVal, setQueueVal] = useState(0);

  useEffect(() => {
    if (machine) setQueueVal(machine.queue_wait_hrs);
  }, [machine]);

  if (!machine) return null;

  const isDown = machine.status !== "operational";

  return (
    <div className="rounded-xl border border-[#C2410C]/40 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
              {machine.id}
            </span>
            <h3 className="text-sm font-bold text-slate-900">{machine.name}</h3>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                isDown
                  ? "bg-rose-100 text-rose-800"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {machine.status}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Hall: <span className="font-medium text-slate-800">{machine.floor_zone || "Main Floor"}</span> ·
            Range: <span className="font-medium text-slate-800">{machine.gsm_range || "100–450 GSM"}</span> ·
            Speed: {machine.base_time_per_1k}h/1k · Cost: {pkr(machine.cost_per_1k)}/1k · Max Batch:{" "}
            {machine.max_batch_meters}m
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
            <span
              className={`rounded-md border px-2 py-0.5 font-mono font-semibold ${
                (machine.maintenance_hours_left ?? 48) <= 10
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-stone-200 bg-[#FAF9F7] text-slate-600"
              }`}
            >
              Service Due: {(machine.maintenance_hours_left ?? 48).toFixed(1)}h left
            </span>
            {machine.active_order_codes && machine.active_order_codes.length > 0 && (
              <span className="rounded-md border border-orange-200 bg-orange-50 px-2 py-0.5 font-mono font-semibold text-[#9A3412]">
                Queued Orders ({machine.active_order_codes.length}):{" "}
                {machine.active_order_codes.join(", ")}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-stone-200 pt-3">
        <div className="flex min-w-[240px] flex-1 items-center gap-3">
          <Sliders className="h-4 w-4 text-[#C2410C]" />
          <label className="flex-1 text-xs font-medium text-slate-700">
            Live Queue Wait:{" "}
            <span className="font-mono font-bold text-slate-900">{queueVal.toFixed(1)} hrs</span>
            <input
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={queueVal}
              onChange={(e) => setQueueVal(Number(e.target.value))}
              className="mt-1 block w-full accent-[#C2410C]"
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={() => onApplyQueue(machine.id, queueVal)}
            className="rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-stone-100 disabled:opacity-50"
          >
            Update Queue &amp; Replan
          </button>
        </div>

        <div className="flex items-center gap-2">
          {isDown ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onRestoreMachine(machine.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Restore Operational
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => onTriggerBreakdown(machine.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Simulate Breakdown on {machine.id}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

