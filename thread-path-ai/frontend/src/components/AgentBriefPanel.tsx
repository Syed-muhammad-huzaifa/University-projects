"use client";

import React, { useState } from "react";
import { Bot, Check, Copy, Download, History, Printer } from "lucide-react";
import type { AgentWorkflowResponse, RouteRunHistoryItem } from "@/lib/api";

interface AgentBriefPanelProps {
  agentOutput: AgentWorkflowResponse | null;
  history: RouteRunHistoryItem[];
}

export function AgentBriefPanel({ agentOutput, history }: AgentBriefPanelProps) {
  const [copied, setCopied] = useState(false);

  const buildMarkdownReport = () => {
    if (!agentOutput) return "";
    return [
      "# ThreadPath AI — Supervisor Shift Report",
      "",
      `- **Agent Mode:** ${agentOutput.agent_mode} (${agentOutput.model_used})`,
      `- **Chosen Route:** ${agentOutput.chosen_path.join(" -> ")}`,
      `- **Total Time:** ${agentOutput.total_time_hrs.toFixed(2)} hrs`,
      `- **Total Cost:** $${agentOutput.total_cost_usd.toFixed(2)}`,
      `- **Tools Used:** ${agentOutput.tool_calls_used.join(", ")}`,
      "",
      "## Supervisor Summary",
      agentOutput.supervisor_brief,
    ].join("\n");
  };

  const handleCopy = async () => {
    const md = buildMarkdownReport();
    if (!md) return;
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const md = buildMarkdownReport();
    if (!md) return;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "threadpath-shift-report.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-[#C2410C]" />
            <h2 className="text-base font-semibold text-slate-900">
              Explainer Agent Supervisor Brief
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {agentOutput && (
              <>
                <span className="rounded-full border border-stone-200 bg-[#FAF9F7] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                  {agentOutput.agent_mode} · {agentOutput.model_used}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-stone-50"
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-stone-50"
                >
                  <Download className="h-3 w-3" />
                  .md
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-stone-50"
                >
                  <Printer className="h-3 w-3" />
                  Print
                </button>
              </>
            )}
          </div>
        </div>

        {agentOutput ? (
          <div className="space-y-2 text-sm text-slate-700">
            <div className="whitespace-pre-line rounded-xl border border-stone-200 bg-[#FAF9F7] p-3.5 text-xs leading-relaxed text-slate-800">
              {agentOutput.supervisor_brief}
            </div>
            <div className="text-[11px] text-slate-500">
              Tools invoked:{" "}
              <span className="font-mono font-semibold text-emerald-700">
                {agentOutput.tool_calls_used.join(", ") || "none"}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Click &ldquo;Plan with AI Agents&rdquo; or &ldquo;Simulate Loom W2 Breakdown&rdquo; to
            generate an exportable supervisor brief via Planner, Recovery, and Explainer agents.
          </p>
        )}
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <History className="h-4 w-4 text-[#C2410C]" />
          <h2 className="text-base font-semibold text-slate-900">
            Execution &amp; Recovery Log
          </h2>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-slate-500">No routing runs recorded yet.</p>
        ) : (
          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-stone-200 bg-[#FAF9F7] px-3 py-2 text-xs"
              >
                <div>
                  <span
                    className={`mr-2 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      item.run_type === "recovery"
                        ? "bg-orange-100 text-[#9A3412]"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {item.run_type}
                    {item.failed_machine_id ? ` (${item.failed_machine_id})` : ""}
                  </span>
                  <span className="font-mono text-slate-700">
                    {item.chosen_path.join(" → ")}
                  </span>
                </div>
                <div className="shrink-0 pl-2 text-right font-mono font-semibold text-slate-900">
                  {item.total_time_hrs.toFixed(1)}h · ${item.total_cost_usd.toFixed(0)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
