"use client";

import React, { useState } from "react";
import { AlertTriangle, Bot, Check, Copy, Download } from "lucide-react";
import { renderRichInline } from "@/components/AgentBriefPanel";
import type { AgentWorkflowResponse } from "@/lib/api";
import { pkr } from "@/lib/money";

/** The AI's written explanation of the plan that is on screen — shown right next to the plan. */
export function PlanReport({
  report,
  contextLabel,
}: {
  report: AgentWorkflowResponse | null;
  contextLabel: string;
}) {
  const [copied, setCopied] = useState(false);
  if (!report) return null;

  const markdown = [
    "# ThreadPath AI — Plan report",
    "",
    `- **For:** ${contextLabel}`,
    `- **Route:** ${report.chosen_path.join(" -> ")}`,
    `- **Time:** ${report.total_time_hrs.toFixed(1)} h`,
    `- **Cost:** ${pkr(report.total_cost_usd)}`,
    "",
    report.supervisor_brief,
  ].join("\n");

  const copy = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "threadpath-plan-report.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="plan-report" className="rounded-xl border border-orange-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-[#C2410C]">
            <Bot className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">AI report for this plan</h2>
            <p className="text-xs text-slate-500">{contextLabel}</p>
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-stone-50"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={download}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-stone-50"
          >
            <Download className="h-3.5 w-3.5" />
            Save
          </button>
        </div>
      </div>

      <div className="mt-3 space-y-1 rounded-xl border border-stone-200 bg-[#FAF9F7] p-3.5 text-sm text-slate-800">
        {renderRichInline(report.supervisor_brief, false)}
      </div>

      {report.fallback_reason && (
        <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Gemini was not available ({report.fallback_reason.toLowerCase()}), so this report was written by the
            built-in backup writer. The numbers are still real.
          </span>
        </div>
      )}
    </section>
  );
}
