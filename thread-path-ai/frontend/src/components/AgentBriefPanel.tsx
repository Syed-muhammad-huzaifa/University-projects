"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Download,
  History,
  KeyRound,
  Printer,
  RotateCcw,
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
  /** Why the live model was bypassed for this answer (quota, bad key, timeout...). */
  fallbackReason?: string | null;
  /** True for a failed request; `retryQuestion` is re-sent by the Retry button. */
  error?: boolean;
  retryQuestion?: string;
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
  {
    icon: Wrench,
    title: "Bottleneck & maintenance risk",
    prompt: "Which loom has the highest preventive maintenance or bottleneck risk right now?",
  },
  {
    icon: Sparkles,
    title: "Compare all four engines",
    prompt: "Compare A*, UCS, BFS, and DFS for this batch with cost vs speed tradeoffs.",
  },
  {
    icon: Zap,
    title: "What if W2 goes down?",
    prompt: "What happens if Rapier Loom W2 goes down right now?",
  },
  {
    icon: ArrowRight,
    title: "Protect the export cutoff",
    prompt: "Recommend the best route to protect our export ship cutoff.",
  },
];

const THINKING_STEPS = [
  "Scanning plant bottlenecks…",
  "Running BFS, DFS, UCS & A* on the live graph…",
  "Grounding the answer in tool output…",
  "Drafting the supervisor brief…",
];

function ThinkingBubble() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((v) => (v + 1) % THINKING_STEPS.length), 1700);
    return () => clearInterval(t);
  }, []);
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-xs text-slate-300"
    >
      <span className="flex items-end gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-orange-400"
            style={{ animationDelay: `${i * 140}ms` }}
          />
        ))}
      </span>
      <span key={step} className="animate-[fadeUp_0.5s_ease_both] font-mono text-[11px]">
        {THINKING_STEPS[step]}
      </span>
    </div>
  );
}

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
  const [applied, setApplied] = useState<Record<string, boolean>>({});
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);

  const awaitingReply = busy && messages.length > 0 && messages[messages.length - 1].role === "user";

  useEffect(() => {
    const el = feedRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages.length, awaitingReply]);

  const handleCopyMessage = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedMsg(id);
    setTimeout(() => setCopiedMsg((cur) => (cur === id ? null : cur)), 1600);
  };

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

  const handleActionClick = (
    key: string,
    action: AgentActionItem,
    suggestedPath?: string[]
  ) => {
    if (action.type === "configure_key") {
      setShowKeyConfig(true);
      return;
    }
    if (action.type === "apply_route" || action.type === "open_algorithms") {
      setApplied((prev) => ({ ...prev, [key]: true }));
    }
    onExecuteAction(action, suggestedPath);
  };

  return (
    <div className="min-w-0 max-w-full space-y-4">
      {/* Interactive Multi-Turn Gemini Supervisor AI Copilot */}
      <div className="min-w-0 max-w-full overflow-hidden rounded-xl border border-stone-200 bg-[#0B0E14] p-4 text-white shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C2410C] text-white shadow-md shadow-orange-950/50">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white sm:text-base">
                Mill assistant
              </h2>
              <p className="text-[11px] text-slate-400">
                Answers using your live factory data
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
                ? "Gemini connected"
                : "Basic mode · add Gemini key"}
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
              {showKeyConfig ? "Hide settings" : "Gemini key"}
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

        {/* Empty state: guided starters */}
        {messages.length === 0 && (
          <div className="mt-4">
            <p className="text-xs leading-relaxed text-slate-400">
              Tap a question below or type your own. The assistant looks at your real machines before it
              answers, and never changes anything on the floor unless you press an action button.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p.title}
                  type="button"
                  disabled={busy}
                  onClick={() => onAskCopilot(p.prompt)}
                  className="group flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-left transition hover:border-orange-400/50 hover:bg-white/[0.07] disabled:opacity-50"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-500/15 text-orange-300 transition group-hover:bg-orange-500/25">
                    <p.icon className="h-3.5 w-3.5" />
                  </span>
                  <span>
                    <span className="block text-xs font-semibold text-white">{p.title}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-slate-400">{p.prompt}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Multi-Turn Conversation Feed */}
        {messages.length > 0 && (
          <>
            <div ref={feedRef} className="mt-4 max-h-[26rem] space-y-3 overflow-y-auto pr-1">
              {messages.map((msg, mIdx) =>
                msg.role === "user" ? (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#C2410C] px-3.5 py-2 text-xs font-medium text-white shadow-sm">
                      {msg.content}
                    </div>
                  </div>
                ) : msg.error ? (
                  <div
                    key={msg.id}
                    role="alert"
                    className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5 text-xs text-rose-100"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold">The copilot couldn&apos;t answer that.</div>
                        <div className="mt-0.5 break-words font-mono text-[10px] text-rose-200/80">
                          {msg.content}
                        </div>
                      </div>
                      {msg.retryQuestion && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onAskCopilot(msg.retryQuestion!)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-300/40 bg-rose-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-rose-100 transition hover:bg-rose-500/25 disabled:opacity-50"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Retry
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 text-xs"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                      <span className="inline-flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold text-emerald-300">
                        <Wrench className="h-3 w-3" />
                        {(msg.toolCalls || []).join(" → ") || "scan_plant_bottlenecks"}
                      </span>
                      <span className="inline-flex items-center gap-2 font-mono text-[10px] text-slate-400">
                        {msg.agentMode === "openai-agents-sdk" ? "gemini" : "deterministic"}
                        {msg.latencyMs != null ? ` · ${(msg.latencyMs / 1000).toFixed(1)}s` : ""}
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg.id, msg.content)}
                          aria-label="Copy answer"
                          className="rounded p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                        >
                          {copiedMsg === msg.id ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </span>
                    </div>

                    {msg.fallbackReason && (
                      <div className="mb-2.5 flex items-start gap-1.5 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                        <span>
                          Live Gemini was unavailable — {msg.fallbackReason.toLowerCase()}. Showing the
                          deterministic, tool-grounded answer instead.
                        </span>
                      </div>
                    )}

                    <div className="space-y-1 text-xs text-slate-100">
                      {renderRichInline(msg.content, true)}
                    </div>

                    {/* Interactive Executable Action Chips (only the latest answer stays actionable) */}
                    {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2.5">
                        {msg.suggestedActions.map((act, idx) => {
                          const key = `${msg.id}-act-${idx}`;
                          const done = applied[key];
                          const stale = mIdx !== messages.length - 1 && act.type === "simulate_breakdown";
                          return (
                            <button
                              key={key}
                              type="button"
                              disabled={busy || stale}
                              title={
                                act.type === "simulate_breakdown"
                                  ? "Marks the machine DOWN in the live plant and re-routes with A*"
                                  : act.type === "apply_route"
                                  ? "Draws this route on the Factory Map"
                                  : undefined
                              }
                              onClick={() => handleActionClick(key, act, msg.suggestedPath)}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold transition disabled:opacity-40 ${
                                done
                                  ? "border-emerald-400/60 bg-emerald-500/25 text-emerald-100"
                                  : act.type === "simulate_breakdown"
                                  ? "border-orange-400/40 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25"
                                  : act.type === "configure_key"
                                  ? "border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25"
                                  : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                              }`}
                            >
                              {done ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : act.type === "simulate_breakdown" ? (
                                <Zap className="h-3 w-3" />
                              ) : act.type === "configure_key" ? (
                                <KeyRound className="h-3 w-3" />
                              ) : (
                                <ArrowRight className="h-3 w-3" />
                              )}
                              {done && act.type === "apply_route" ? "Route locked on map" : act.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )
              )}
              {awaitingReply && <ThinkingBubble />}
            </div>

            {/* Quick follow-ups */}
            <div className="mt-3 flex max-w-full gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p.title}
                  type="button"
                  disabled={busy}
                  onClick={() => onAskCopilot(p.prompt)}
                  className="shrink-0 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-slate-300 transition hover:border-orange-400/50 hover:text-white disabled:opacity-50"
                >
                  {p.title}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Chat Input Form */}
        <form onSubmit={handleAskSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={500}
            aria-label="Ask the AI copilot"
            placeholder="Ask anything — e.g. 'What happens if W2 goes down?' or 'Compare A* vs BFS'..."
            className="flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#EA580C] focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={busy || !question.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#C2410C] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#9A3412] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {awaitingReply ? "Thinking…" : "Ask AI Copilot"}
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
              {agentOutput.fallback_reason && (
                <div className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                  <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>
                    Live Gemini was unavailable — {agentOutput.fallback_reason.toLowerCase()}. This brief was
                    generated by the deterministic, tool-grounded fallback.
                  </span>
                </div>
              )}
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
