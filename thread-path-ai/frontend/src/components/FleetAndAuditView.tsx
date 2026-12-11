"use client";

import React, { useState } from "react";
import { pkr } from "@/lib/money";
import { Download, RefreshCw } from "lucide-react";
import { GeminiConfigCard } from "@/components/GeminiConfigCard";
import type {
  AgentStatusResponse,
  Machine,
  MachineStatus,
  RouteRunHistoryItem,
} from "@/lib/api";

interface FleetAndAuditViewProps {
  machines: Machine[];
  history: RouteRunHistoryItem[];
  agentStatus: AgentStatusResponse | null;
  busy: boolean;
  onUpdateMachine: (
    machineId: string,
    payload: { status?: MachineStatus; queue_wait_hrs?: number }
  ) => void;
  onResetFactory: () => void;
  onAgentStatusUpdated: (next: AgentStatusResponse) => void;
}

export function FleetAndAuditView({
  machines,
  history,
  agentStatus,
  busy,
  onUpdateMachine,
  onResetFactory,
  onAgentStatusUpdated,
}: FleetAndAuditViewProps) {
  const [filter, setFilter] = useState<"all" | "plan" | "recovery">("all");
  const physicalMachines = machines.filter((m) => !m.stage.startsWith("virtual"));
  const filteredHistory = history.filter(
    (item) => filter === "all" || item.run_type === filter
  );

  const exportCsv = () => {
    const header =
      "id,run_type,failed_machine,algorithm,path,total_time_hrs,total_cost_usd,recovery_ms,created_at";
    const rows = filteredHistory.map((r) =>
      [
        r.id,
        r.run_type,
        r.failed_machine_id || "",
        r.chosen_algorithm,
        `"${r.chosen_path.join(" -> ")}"`,
        r.total_time_hrs,
        r.total_cost_usd,
        r.recovery_time_ms ?? "",
        r.created_at,
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "threadpath-audit-ledger.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <GeminiConfigCard
        agentStatus={agentStatus}
        onStatusUpdated={onAgentStatusUpdated}
        variant="light"
      />

      <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              All machines
            </h2>
            <p className="text-xs text-slate-500">
              Live machine status, energy draw, batch capacity, and queue delays.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onResetFactory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-stone-100 disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reset All Operational
          </button>
        </div>

        {/* Mobile Machine Cards */}
        <div className="grid grid-cols-1 gap-2.5 md:hidden">
          {physicalMachines.map((m) => (
            <div key={`mob-${m.id}`} className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-[#C2410C]">{m.id}</span>
                    <span className="text-xs font-semibold text-slate-900">{m.name}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {m.floor_zone || m.stage} · {m.gsm_range || "100–450 GSM"}
                  </div>
                </div>
                <select
                  disabled={busy}
                  value={m.status}
                  onChange={(e) =>
                    onUpdateMachine(m.id, { status: e.target.value as MachineStatus })
                  }
                  className={`rounded-md border px-2 py-1 font-mono text-[11px] font-semibold ${
                    m.status === "operational"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                  }`}
                >
                  <option value="operational">Operational</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="down">Down</option>
                </select>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-2 text-[11px] text-slate-600">
                <div>
                  Service: <strong className="text-slate-900">{(m.maintenance_hours_left ?? 48).toFixed(1)}h</strong>
                  {m.active_order_codes && m.active_order_codes.length > 0 && (
                    <span className="ml-2 font-mono text-[#9A3412]">
                      · {m.active_order_codes.join(", ")}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <span>Queue:</span>
                  <span className="font-mono font-bold text-slate-900">{m.queue_wait_hrs.toFixed(1)}h</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      onUpdateMachine(m.id, { queue_wait_hrs: Math.max(0, m.queue_wait_hrs - 1) })
                    }
                    className="rounded border border-stone-300 bg-white px-2 py-0.5 text-xs text-slate-700"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onUpdateMachine(m.id, { queue_wait_hrs: m.queue_wait_hrs + 1 })}
                    className="rounded border border-stone-300 bg-white px-2 py-0.5 text-xs text-slate-700"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FAF9F7] text-slate-500">
                <th className="px-3 py-2 font-semibold">ID</th>
                <th className="px-3 py-2 font-semibold">Machine &amp; Floor Zone</th>
                <th className="px-3 py-2 font-semibold">GSM Spec</th>
                <th className="px-3 py-2 font-semibold">Service Due</th>
                <th className="px-3 py-2 font-semibold">Active Orders</th>
                <th className="px-3 py-2 font-semibold">Cost (Rs per 1,000 m)</th>
                <th className="px-3 py-2 font-semibold">Queue (hrs)</th>
                <th className="px-3 py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {physicalMachines.map((m) => (
                <tr key={m.id} className="border-b border-stone-100 hover:bg-stone-50">
                  <td className="px-3 py-2 font-mono font-bold text-[#C2410C]">{m.id}</td>
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-900">{m.name}</div>
                    <div className="text-[11px] text-slate-500">{m.floor_zone || m.stage}</div>
                  </td>
                  <td className="px-3 py-2 text-xs text-slate-600">
                    {m.gsm_range || "100–450 GSM"}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs tabular-nums">
                    <span
                      className={
                        (m.maintenance_hours_left ?? 48) <= 10
                          ? "rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800"
                          : "text-slate-600"
                      }
                    >
                      {(m.maintenance_hours_left ?? 48).toFixed(1)}h
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-700">
                    {m.active_order_codes && m.active_order_codes.length > 0
                      ? m.active_order_codes.join(", ")
                      : "Idle"}
                  </td>
                  <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                    {pkr(m.cost_per_1k)}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="w-10 font-mono tabular-nums text-slate-900">
                        {m.queue_wait_hrs.toFixed(1)}h
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          onUpdateMachine(m.id, {
                            queue_wait_hrs: Math.max(0, m.queue_wait_hrs - 1),
                          })
                        }
                        className="rounded border border-stone-300 bg-white px-1.5 text-xs text-slate-700 hover:bg-stone-100"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          onUpdateMachine(m.id, { queue_wait_hrs: m.queue_wait_hrs + 1 })
                        }
                        className="rounded border border-stone-300 bg-white px-1.5 text-xs text-slate-700 hover:bg-stone-100"
                      >
                        +
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      disabled={busy}
                      value={m.status}
                      onChange={(e) =>
                        onUpdateMachine(m.id, {
                          status: e.target.value as MachineStatus,
                        })
                      }
                      className={`rounded-md border px-2 py-1 font-mono text-xs font-semibold ${
                        m.status === "operational"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-rose-200 bg-rose-50 text-rose-800"
                      }`}
                    >
                      <option value="operational">Operational</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="down">Down</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              History of routing &amp; recoveries
            </h2>
            <p className="text-xs text-slate-500">
              Historical record of production plans and machine fault recoveries.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(["all", "plan", "recovery"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilter(t)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${
                  filter === t
                    ? "bg-[#C2410C] text-white"
                    : "border border-stone-200 bg-[#FAF9F7] text-slate-700 hover:border-stone-300"
                }`}
              >
                {t}
              </button>
            ))}
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-stone-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Mobile Audit Cards */}
        <div className="space-y-2 md:hidden">
          {filteredHistory.map((r) => (
            <div key={`hist-mob-${r.id}`} className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                    r.run_type === "recovery"
                      ? "bg-orange-100 text-[#9A3412]"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  #{r.id} · {r.run_type}
                  {r.failed_machine_id ? ` (${r.failed_machine_id})` : ""}
                </span>
                <span className="font-mono font-semibold text-slate-900">
                  {r.total_time_hrs.toFixed(1)}h · {pkr(r.total_cost_usd)}
                </span>
              </div>
              <div className="mt-1.5 font-mono text-[11px] text-slate-700">
                {r.chosen_path.join(" → ")}
              </div>
            </div>
          ))}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FAF9F7] text-slate-500">
                <th className="px-3 py-2 font-semibold">Run ID</th>
                <th className="px-3 py-2 font-semibold">Type</th>
                <th className="px-3 py-2 font-semibold">Route</th>
                <th className="px-3 py-2 font-semibold">Time</th>
                <th className="px-3 py-2 font-semibold">Cost</th>
                <th className="px-3 py-2 font-semibold">Recovery Latency</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.map((r) => (
                <tr key={r.id} className="border-b border-stone-100">
                  <td className="px-3 py-2 font-mono text-slate-500">#{r.id}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        r.run_type === "recovery"
                          ? "bg-orange-100 text-[#9A3412]"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {r.run_type}
                      {r.failed_machine_id ? ` (${r.failed_machine_id})` : ""}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-slate-700">
                    {r.chosen_path.join(" → ")}
                  </td>
                  <td className="px-3 py-2 font-mono tabular-nums text-slate-800">
                    {r.total_time_hrs.toFixed(2)}h
                  </td>
                  <td className="px-3 py-2 font-mono tabular-nums text-[#C2410C]">
                    {pkr(r.total_cost_usd)}
                  </td>
                  <td className="px-3 py-2 font-mono tabular-nums text-slate-600">
                    {r.recovery_time_ms !== null ? `${r.recovery_time_ms.toFixed(3)} ms` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

