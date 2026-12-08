"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  Download,
  History,
  KeyRound,
  Printer,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  Wrench,
  Zap,
} from "lucide-react";
import { GeminiConfigCard } from "@/components/GeminiConfigCard";
import type {
  AgentActionItem,
  AgentStatusResponse,
  AgentWorkflowResponse,
  RouteRunHistoryItem,
} from "@/lib/api";

export interface CopilotMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  agentMode?: string;
  modelUsed?: string;
  latencyMs?: number | null;
  toolCalls?: string[];
  suggestedPath?: string[];
  suggestedActions?: AgentActionItem[];
}

interface AgentBriefPanelProps {
  agentOutput: AgentWorkflowResponse | null;
  agentStatus: AgentStatusResponse | null;
  messages: CopilotMessage[];
  history: RouteRunHistoryItem[];
  busy: boolean;
  onAskCopilot: (question: string) => void;
  onClearChat: () => void;
  onExecuteAction: (action: AgentActionItem, suggestedPath?: string[]) => void;
  onAgentStatusUpdated: (next: AgentStatusResponse) => void;
}

const SUGGESTED_PROMPTS = [
  "Which loom has the highest preventive maintenance or bottleneck risk right now?",
  "Compare A*, UCS, BFS, and DFS for this batch with cost vs speed tradeoffs.",
  "What happens if Rapier Loom W2 goes down right now?",
  "Recommend the best route to protect our export ship cutoff.",
];

function renderInlineSegments(line: string, dark: boolean) {
  // Tokenize **bold**, `code`, and strict *italic* without mistaking literal "A*" for an italic delimiter
  const parts = line.split(
    /(\*\*[\s\S]+?\*\*|`[^`]+`|(?<!\w)\*[^\s*](?:[^*\n]*?[^\s*])?\*(?!\w))/g
  );
  return parts.map((part, pIdx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong
          key={pIdx}
          className={dark ? "font-bold text-white" : "font-bold text-slate-900"}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={pIdx}
          className={
            dark
              ? "rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-orange-300"
              : "rounded bg-stone-200/80 px-1.5 py-0.5 font-mono text-[11px] text-[#9A3412]"
          }
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em
          key={pIdx}
          className={dark ? "italic text-slate-200" : "italic text-slate-700"}
        >
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={pIdx}>{part}</React.Fragment>;
  });
}

function renderRichInline(text: string, dark = false) {
  return text.split("\n").map((rawLine, lineIdx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      return <div key={`line-${lineIdx}`} className="h-1.5" />;
    }
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const content = trimmed.slice(2);
      return (
        <div key={`line-${lineIdx}`} className="flex items-start gap-2 leading-relaxed">
          <span
            className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
              dark ? "bg-emerald-400" : "bg-[#C2410C]"
            }`}
          />
          <div className="min-w-0 flex-1">{renderInlineSegments(content, dark)}</div>
        </div>
      );
    }
    if (trimmed.startsWith("### ") || trimmed.startsWith("## ")) {
      const heading = trimmed.replace(/^#{2,3}\s+/, "");
      return (
        <div
          key={`line-${lineIdx}`}
          className={`pt-1 font-semibold ${dark ? "text-orange-300" : "text-slate-900"}`}
        >
          {renderInlineSegments(heading, dark)}
        </div>
      );
    }
    return (
      <div key={`line-${lineIdx}`} className="leading-relaxed">
        {renderInlineSegments(trimmed, dark)}
      </div>
    );
  });
}

export function AgentBriefPanel({
  agentOutput,
  agentStatus,
  messages,
  history,
  busy,
  onAskCopilot,
  onClearChat,
  onExecuteAction,
  onAgentStatusUpdated,
}: AgentBriefPanelProps) {
  const [copied, setCopied] = useState(false);
  const [question, setQuestion] = useState("");
  const [showKeyConfig, setShowKeyConfig] = useState(false);
  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length]);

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

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = question.trim();
    if (!clean || busy) return;
    setQuestion("");
    onAskCopilot(clean);
  };

  const handleActionClick = (action: AgentActionItem, suggestedPath?: string[]) => {
    if (action.type === "configure_key") {
      setShowKeyConfig(true);
      return;
    }
    onExecuteAction(action, suggestedPath);
  };

  return (
    <div className="space-y-4">
      {/* Interactive Multi-Turn Gemini Supervisor AI Copilot */}
      <div className="rounded-xl border border-stone-200 bg-[#0B0E14] p-4 text-white shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C2410C] text-white shadow-md shadow-orange-950/50">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white sm:text-base">
                Gemini Supervisor AI Copilot
              </h2>
              <p className="text-[11px] text-slate-400">
                Multi-turn plant advisor grounded in Neon DB telemetry &amp; A* search tools
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                agentStatus?.gemini_configured
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                  : "border-orange-400/40 bg-orange-500/15 text-orange-200"
              }`}
            >
              {agentStatus?.gemini_configured
                ? `LIVE · ${agentStatus.gemini_model || agentStatus.active_model}`
                : "FALLBACK · ADD GEMINI KEY"}
            </span>

            <button
              type="button"
              onClick={() => setShowKeyConfig((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold transition ${
                showKeyConfig
                  ? "border-[#EA580C] bg-[#C2410C] text-white"
                  : "border-white/20 bg-white/5 text-slate-200 hover:border-white/40 hover:bg-white/10"
              }`}
            >
              <Settings2 className="h-3 w-3" />
              {showKeyConfig ? "Hide Key Settings" : "Configure Gemini Key"}
            </button>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={onClearChat}
                title="Clear conversation"
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] text-slate-300 transition hover:border-white/30 hover:text-white"
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Inline Gemini API Key Settings Drawer */}
        {showKeyConfig && (
          <div className="mt-3.5">
            <GeminiConfigCard
              agentStatus={agentStatus}
              onStatusUpdated={onAgentStatusUpdated}
              variant="dark"
            />
          </div>
        )}

        {/* Quick Prompts */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              disabled={busy}
              onClick={() => onAskCopilot(p)}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-left text-[11px] text-slate-300 transition hover:border-orange-400/50 hover:text-white disabled:opacity-50"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Multi-Turn Conversation Feed */}
        {messages.length > 0 && (
          <div className="mt-4 max-h-96 space-y-3 overflow-y-auto pr-1">
            {messages.map((msg) =>
              msg.role === "user" ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#C2410C] px-3.5 py-2 text-xs font-medium text-white shadow-sm">
                    {msg.content}
                  </div>
                </div>
              ) : (
                <div
                  key={msg.id}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 text-xs"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-emerald-300">
                      <Wrench className="h-3 w-3" />
                      Tools: {(msg.toolCalls || []).join(" -> ") || "scan_plant_bottlenecks"}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {msg.agentMode || "deterministic"} · {msg.modelUsed || "deterministic"}
                      {msg.latencyMs != null ? ` · ${msg.latencyMs.toFixed(0)}ms` : ""}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-100">
                    {renderRichInline(msg.content, true)}
                  </div>

                  {/* Interactive Executable Action Chips */}
                  {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2.5">
                      {msg.suggestedActions.map((act, idx) => (
                        <button
                          key={`${msg.id}-act-${idx}`}
                          type="button"
                          disabled={busy}
                          onClick={() => handleActionClick(act, msg.suggestedPath)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold transition disabled:opacity-50 ${
                            act.type === "simulate_breakdown"
                              ? "border-orange-400/40 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25"
                              : act.type === "configure_key"
                              ? "border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25"
                              : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                          }`}
                        >
                          {act.type === "simulate_breakdown" ? (
                            <Zap className="h-3 w-3" />
                          ) : act.type === "configure_key" ? (
                            <KeyRound className="h-3 w-3" />
                          ) : (
                            <ArrowRight className="h-3 w-3" />
                          )}
                          {act.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
            <div ref={threadEndRef} />
          </div>
        )}

        {/* Chat Input Form */}
        <form onSubmit={handleAskSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything — e.g. 'What happens if W2 goes down?' or 'Compare A* vs BFS'..."
            className="flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#EA580C] focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={busy || !question.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#C2410C] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#9A3412] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {busy ? "Analyzing..." : "Ask AI Copilot"}
          </button>
        </form>
      </div>

      {/* Explainer Shift Brief & Audit Log */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#C2410C]" />
              <h2 className="text-base font-semibold text-slate-900">
                Explainer Agent Supervisor Brief
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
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
              <div className="space-y-1 rounded-xl border border-stone-200 bg-[#FAF9F7] p-3.5 text-xs text-slate-800">
                {renderRichInline(agentOutput.supervisor_brief, false)}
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
              Click &ldquo;Plan Best Route with AI&rdquo; or &ldquo;Simulate Loom W2 Breakdown&rdquo;
              to generate an exportable supervisor brief via Planner, Recovery, and Explainer agents.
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
    </div>
  );
}
