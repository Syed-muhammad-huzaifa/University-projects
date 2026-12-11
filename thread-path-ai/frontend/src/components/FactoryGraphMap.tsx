"use client";

import React from "react";
import { pkr, pkrShort } from "@/lib/money";
import type { Machine, Transfer } from "@/lib/api";

interface FactoryGraphMapProps {
  machines: Machine[];
  transfers: Transfer[];
  activePath: string[];
  previousPath?: string[];
  fabricType?: string;
  selectedMachineId?: string | null;
  onSelectMachine: (machine: Machine) => void;
  busy?: boolean;
}

const STAGE_HEADERS = [
  { label: "Intake", x: 40 },
  { label: "1. Spinning", x: 180 },
  { label: "2. Weaving", x: 340 },
  { label: "3. Dyeing", x: 510 },
  { label: "4. Finishing", x: 680 },
  { label: "5. Packing", x: 840 },
  { label: "Dispatch", x: 970 },
];

function fabricKeyFromLabel(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes("denim")) return "denim";
  if (lower.includes("poly") || lower.includes("synthetic")) return "polyester";
  if (lower.includes("linen") || lower.includes("organic")) return "linen";
  return "cotton";
}

function isEdgeInPath(fromId: string, toId: string, path: string[]): boolean {
  for (let i = 0; i < path.length - 1; i++) {
    if (path[i] === fromId && path[i + 1] === toId) return true;
  }
  return false;
}

const STAGE_GROUPS: { key: string[]; label: string }[] = [
  { key: ["spinning"], label: "1. Spinning (making yarn)" },
  { key: ["weaving"], label: "2. Weaving (making fabric)" },
  { key: ["dyeing", "dye_finish"], label: "3. Dyeing (adding color)" },
  { key: ["finishing"], label: "4. Finishing (softening & setting)" },
  { key: ["packing"], label: "5. Packing & shipping" },
];

export function FactoryGraphMap({
  machines,
  transfers,
  activePath,
  previousPath = [],
  fabricType = "Export Cotton",
  selectedMachineId = null,
  onSelectMachine,
  busy = false,
}: FactoryGraphMapProps) {
  const byId = new Map(machines.map((m) => [m.id, m]));
  const activeSet = new Set(activePath);
  const fabricKey = fabricKeyFromLabel(fabricType);

  const supportsSelectedFabric = (m: Machine) =>
    !m.supported_fabrics ||
    m.supported_fabrics.includes("all") ||
    m.supported_fabrics.includes(fabricKey);

  const physicalActiveSteps = activePath
    .map((id) => byId.get(id))
    .filter((m): m is Machine => Boolean(m && !m.stage.startsWith("virtual")));

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Factory floor · {fabricType}
          </h2>
          <p className="text-xs text-slate-500">
            Follow the green line from left (raw yarn) to right (shipping). Tap a machine for details.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Your order&apos;s route
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-rose-600" />
            Broken
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />
            Busy or service due
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full border border-stone-300 bg-stone-200" />
            Can&apos;t handle this fabric
          </span>
        </div>
      </div>

      {/* Plain-English Active Line Summary */}
      {physicalActiveSteps.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/50 px-3 py-2 text-xs">
          <span className="mr-1 font-semibold text-emerald-900">Your order goes through:</span>
          {physicalActiveSteps.map((step, idx) => (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => onSelectMachine(step)}
                className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2 py-0.5 font-medium text-slate-800 transition hover:border-[#C2410C]"
              >
                <span className="font-mono text-[11px] font-bold text-emerald-700">
                  {step.id}
                </span>
                <span className="hidden text-[11px] text-slate-600 sm:inline">
                  {step.name.replace(` ${step.id}`, "")}
                </span>
              </button>
              {idx < physicalActiveSteps.length - 1 && (
                <span className="text-emerald-700">→</span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Mobile Interactive Stage Cards (zero horizontal scroll) */}
      <div className="space-y-3 md:hidden">
        {STAGE_GROUPS.map((group) => {
          const groupMachines = machines.filter((m) => group.key.includes(m.stage));
          if (!groupMachines.length) return null;
          return (
            <div key={group.label} className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-3">
              <div className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-600">
                {group.label}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {groupMachines.map((machine) => {
                  const isDown = machine.status !== "operational";
                  const compatible = supportsSelectedFabric(machine);
                  const inActive = activeSet.has(machine.id);
                  const isSelected = selectedMachineId === machine.id;
                  const loadCount = machine.active_order_codes?.length || 0;
                  const serviceSoon = (machine.maintenance_hours_left ?? 48) <= 10;

                  return (
                    <button
                      key={machine.id}
                      type="button"
                      disabled={busy}
                      onClick={() => onSelectMachine(machine)}
                      className={`rounded-lg border p-2.5 text-left transition ${
                        isSelected
                          ? "border-[#C2410C] bg-orange-50/70 ring-1 ring-[#C2410C]"
                          : isDown
                          ? "border-rose-300 bg-rose-50"
                          : !compatible
                          ? "border-stone-200 bg-stone-100 opacity-65"
                          : inActive
                          ? "border-emerald-400 bg-emerald-50"
                          : "border-stone-200 bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {machine.id} · {machine.name.replace(` ${machine.id}`, "")}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            isDown
                              ? "bg-rose-600 text-white"
                              : !compatible
                              ? "bg-stone-300 text-slate-700"
                              : inActive
                              ? "bg-emerald-600 text-white"
                              : "bg-stone-200 text-slate-700"
                          }`}
                        >
                          {isDown ? "DOWN" : !compatible ? "EXCLUDED" : inActive ? "ACTIVE" : "READY"}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                        <span>Queue: {machine.queue_wait_hrs.toFixed(1)}h</span>
                        <span>· {pkr(machine.cost_per_1k)}/1k</span>
                        {loadCount > 0 && (
                          <span className="font-semibold text-[#9A3412]">
                            · {loadCount} order{loadCount > 1 ? "s" : ""}
                          </span>
                        )}
                        {serviceSoon && (
                          <span className="font-semibold text-amber-700">
                            · Service {machine.maintenance_hours_left}h
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tablet & Desktop Interactive Floor SVG Map */}
      <div className="hidden overflow-x-auto md:block">
        <svg
          viewBox="0 0 1020 440"
          className="h-auto w-full min-w-[720px] select-none rounded-xl border border-stone-200 bg-[#FAF9F7]"
        >
          <defs>
            <pattern id="twin-swiss-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="#e7e5e4"
                strokeWidth="0.7"
              />
            </pattern>
            <marker
              id="arrow-muted"
              markerWidth="8"
              markerHeight="8"
              refX="22"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L7,3 z" fill="#cbd5e1" />
            </marker>
            <marker
              id="arrow-active"
              markerWidth="8"
              markerHeight="8"
              refX="22"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L7,3 z" fill="#059669" />
            </marker>
          </defs>

          <rect width="1020" height="440" fill="url(#twin-swiss-grid)" />

          {STAGE_HEADERS.map((h) => (
            <text
              key={h.label}
              x={h.x}
              y={24}
              textAnchor="middle"
              className="fill-slate-500 font-mono text-[10px] font-semibold uppercase tracking-wider"
            >
              {h.label}
            </text>
          ))}

          {transfers.map((edge) => {
            const from = byId.get(edge.from_id);
            const to = byId.get(edge.to_id);
            if (!from || !to) return null;

            const isActive = isEdgeInPath(edge.from_id, edge.to_id, activePath);
            if (isActive) return null;

            const isPrevious =
              previousPath.length > 0 &&
              isEdgeInPath(edge.from_id, edge.to_id, previousPath);

            const isBlocked =
              from.status !== "operational" ||
              to.status !== "operational" ||
              !supportsSelectedFabric(from) ||
              !supportsSelectedFabric(to);

            return (
              <line
                key={`${edge.from_id}-${edge.to_id}`}
                x1={from.pos_x}
                y1={from.pos_y}
                x2={to.pos_x}
                y2={to.pos_y}
                stroke={isPrevious ? "#c2410c" : isBlocked ? "#e7e5e4" : "#cbd5e1"}
                strokeWidth={isPrevious ? 2.5 : 1.3}
                strokeDasharray={isPrevious ? "6 4" : isBlocked ? "3 3" : undefined}
                opacity={isBlocked && !isPrevious ? 0.65 : 0.95}
                markerEnd="url(#arrow-muted)"
              />
            );
          })}

          {transfers.map((edge) => {
            const from = byId.get(edge.from_id);
            const to = byId.get(edge.to_id);
            if (!from || !to) return null;
            const isActive = isEdgeInPath(edge.from_id, edge.to_id, activePath);
            if (!isActive) return null;

            return (
              <g key={`active-${edge.from_id}-${edge.to_id}`}>
                <line
                  x1={from.pos_x}
                  y1={from.pos_y}
                  x2={to.pos_x}
                  y2={to.pos_y}
                  stroke="#bbf7d0"
                  strokeWidth={6}
                />
                <line
                  x1={from.pos_x}
                  y1={from.pos_y}
                  x2={to.pos_x}
                  y2={to.pos_y}
                  stroke="#059669"
                  strokeWidth={3}
                  className="animate-thread-flow"
                  markerEnd="url(#arrow-active)"
                />
              </g>
            );
          })}

          {machines.map((machine) => {
            const isVirtual = machine.stage.startsWith("virtual");
            const isDown = machine.status !== "operational";
            const compatible = supportsSelectedFabric(machine);
            const inActive = activeSet.has(machine.id);
            const isSelected = selectedMachineId === machine.id;
            const highQueue = !isDown && compatible && machine.queue_wait_hrs >= 3.0;

            let fill = "#ffffff";
            let border = "#cbd5e1";
            let textColor = "#0f172a";

            if (isVirtual) {
              fill = "#0f172a";
              border = "#0f172a";
              textColor = "#ffffff";
            } else if (isDown) {
              fill = "#fef2f2";
              border = "#dc2626";
              textColor = "#991b1b";
            } else if (!compatible) {
              fill = "#f5f5f4";
              border = "#d6d3d1";
              textColor = "#a8a29e";
            } else if (inActive) {
              fill = "#ecfdf5";
              border = "#059669";
              textColor = "#065f46";
            } else if (highQueue) {
              fill = "#fff7ed";
              border = "#c2410c";
              textColor = "#9a3412";
            }

            return (
              <g
                key={machine.id}
                onClick={() => {
                  if (!isVirtual && !busy) onSelectMachine(machine);
                }}
                className={isVirtual ? "cursor-default" : "cursor-pointer"}
              >
                <title>
                  {`${machine.name} (${machine.status}) — Queue: ${machine.queue_wait_hrs}h | Cost: ${pkr(machine.cost_per_1k)}/1k | Max Batch: ${machine.max_batch_meters}m`}
                </title>
                {isSelected && (
                  <rect
                    x={machine.pos_x - 37}
                    y={machine.pos_y - 27}
                    width={74}
                    height={54}
                    rx={12}
                    fill="none"
                    stroke="#c2410c"
                    strokeWidth={2}
                    strokeDasharray="4 2"
                  />
                )}
                <rect
                  x={machine.pos_x - 32}
                  y={machine.pos_y - 22}
                  width={64}
                  height={44}
                  rx={10}
                  fill={fill}
                  stroke={border}
                  strokeDasharray={!compatible && !isDown ? "4 2" : undefined}
                  strokeWidth={inActive || isDown ? 2.2 : 1.4}
                />
                <text
                  x={machine.pos_x}
                  y={machine.pos_y - 2}
                  textAnchor="middle"
                  fill={textColor}
                  className="font-mono text-xs font-bold"
                >
                  {machine.id}
                </text>
                {!isVirtual && (
                  <text
                    x={machine.pos_x}
                    y={machine.pos_y + 13}
                    textAnchor="middle"
                    fill={
                      isDown
                        ? "#b91c1c"
                        : !compatible
                        ? "#a8a29e"
                        : highQueue
                        ? "#9a3412"
                        : inActive
                        ? "#047857"
                        : "#64748b"
                    }
                    className="font-mono text-[9px] font-medium"
                  >
                    {isDown
                      ? "DOWN"
                      : !compatible
                      ? "INCOMPAT"
                      : highQueue
                      ? `Q:${machine.queue_wait_hrs.toFixed(1)}h`
                      : `${pkrShort(machine.cost_per_1k)}/k`}
                  </text>
                )}
                {!isVirtual && (machine.active_order_codes?.length || 0) > 1 && (
                  <g>
                    <rect
                      x={machine.pos_x + 14}
                      y={machine.pos_y - 29}
                      width={26}
                      height={14}
                      rx={7}
                      fill="#C2410C"
                    />
                    <text
                      x={machine.pos_x + 27}
                      y={machine.pos_y - 19}
                      textAnchor="middle"
                      fill="#ffffff"
                      className="font-mono text-[8px] font-bold"
                    >
                      {machine.active_order_codes?.length}x
                    </text>
                  </g>
                )}
                {!isVirtual && (machine.maintenance_hours_left ?? 48) <= 10 && !isDown && (
                  <circle
                    cx={machine.pos_x - 24}
                    cy={machine.pos_y - 16}
                    r={4}
                    fill="#f59e0b"
                    stroke="#ffffff"
                    strokeWidth={1.2}
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

