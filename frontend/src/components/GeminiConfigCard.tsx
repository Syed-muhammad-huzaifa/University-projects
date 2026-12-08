"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  threadPathApi,
  type AgentConfigResponse,
  type AgentStatusResponse,
} from "@/lib/api";

interface GeminiConfigCardProps {
  agentStatus: AgentStatusResponse | null;
  onStatusUpdated: (next: AgentStatusResponse) => void;
  variant?: "dark" | "light";
  compact?: boolean;
}

const DEFAULT_MODELS = ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"];

export function GeminiConfigCard({
  agentStatus,
  onStatusUpdated,
  variant = "light",
  compact = false,
}: GeminiConfigCardProps) {
  const isDark = variant === "dark";
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [model, setModel] = useState(agentStatus?.gemini_model || "gemini-2.5-flash");
  const [verifyBeforeSave, setVerifyBeforeSave] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
    latencyMs?: number | null;
  } | null>(null);

  useEffect(() => {
    if (agentStatus?.gemini_model) {
      setModel(agentStatus.gemini_model);
    }
  }, [agentStatus?.gemini_model]);

  const models = agentStatus?.available_models?.length
    ? agentStatus.available_models
    : DEFAULT_MODELS;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res: AgentConfigResponse = await threadPathApi.saveAgentConfig({
        gemini_api_key: apiKey.trim() || undefined,
        gemini_model: model,
        verify_connection: verifyBeforeSave,
      });
      onStatusUpdated(res);
      if (res.verified || !verifyBeforeSave) {
        setApiKey("");
      }
      setFeedback({
        ok: res.verified || !verifyBeforeSave,
        text: res.message,
        latencyMs: res.latency_ms,
      });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async () => {
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await threadPathApi.saveAgentConfig({
        gemini_model: model,
        clear_key: true,
        verify_connection: false,
      });
      onStatusUpdated(res);
      setApiKey("");
      setFeedback({
        ok: true,
        text: res.message,
      });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`rounded-xl border p-4 ${
        isDark
          ? "border-white/15 bg-white/[0.04] text-white"
          : "border-stone-200 bg-white text-slate-900 shadow-sm"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              isDark ? "bg-[#C2410C]/25 text-orange-300" : "bg-orange-50 text-[#C2410C]"
            }`}
          >
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"}`}>
              Gemini AI Engine &amp; API Key Admin
            </h3>
            {!compact && (
              <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                Set &amp; test your Google Gemini key live — persisted to backend runtime &amp; `.env`
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {agentStatus?.masked_key && (
            <span
              className={`whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                isDark
                  ? "border-white/15 bg-black/40 text-slate-300"
                  : "border-stone-200 bg-[#FAF9F7] text-slate-700"
              }`}
            >
              KEY: {agentStatus.masked_key}
            </span>
          )}
          <span
            className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
              agentStatus?.gemini_configured
                ? isDark
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
                : isDark
                ? "border-orange-400/40 bg-orange-500/15 text-orange-200"
                : "border-orange-200 bg-orange-50 text-[#C2410C]"
            }`}
          >
            {agentStatus?.gemini_configured
              ? `LIVE · ${agentStatus.gemini_model || "gemini-2.5-flash"}`
              : "FALLBACK MODE"}
          </span>
        </div>
      </div>

      <form onSubmit={handleSave} className="mt-3.5 space-y-3">
        <div className="grid gap-2.5 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <label
              className={`mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider ${
                isDark ? "text-slate-400" : "text-slate-500"
              }`}
            >
              Google Gemini API Key
            </label>
            <div className="relative">
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={
                  agentStatus?.gemini_configured
                    ? `Saved ${agentStatus.masked_key} · Paste new key`
                    : "Paste Google AI Studio key (AIza...)"
                }
                className={`w-full rounded-lg border px-3 py-2 pr-9 font-mono text-xs focus:outline-none ${
                  isDark
                    ? "border-white/15 bg-black/50 text-white placeholder:text-slate-500 focus:border-[#EA580C]"
                    : "border-stone-300 bg-[#FAF9F7] text-slate-900 placeholder:text-slate-400 focus:border-[#C2410C]"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${
                  isDark ? "text-slate-400 hover:text-white" : "text-slate-400 hover:text-slate-700"
                }`}
              >
                {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <div className="sm:col-span-5">
            <label
              className={`mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider ${
                isDark ? "text-slate-400" : "text-slate-500"
              }`}
            >
              Gemini Model
            </label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className={`w-full rounded-lg border px-3 py-2 font-mono text-xs focus:outline-none ${
                isDark
                  ? "border-white/15 bg-black/50 text-white focus:border-[#EA580C]"
                  : "border-stone-300 bg-[#FAF9F7] text-slate-900 focus:border-[#C2410C]"
              }`}
            >
              {models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <label
            className={`inline-flex cursor-pointer items-center gap-1.5 text-[11px] ${
              isDark ? "text-slate-300" : "text-slate-600"
            }`}
          >
            <input
              type="checkbox"
              checked={verifyBeforeSave}
              onChange={(e) => setVerifyBeforeSave(e.target.checked)}
              className="rounded border-stone-300 text-[#C2410C] focus:ring-[#C2410C]"
            />
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Test live Gemini ping before saving
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {agentStatus?.gemini_configured && (
              <button
                type="button"
                disabled={saving}
                onClick={handleClearKey}
                className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                  isDark
                    ? "border-rose-400/30 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
                    : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Key
              </button>
            )}
            <button
              type="submit"
              disabled={saving || (!apiKey.trim() && !agentStatus?.gemini_configured)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C2410C] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#9A3412] disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  {verifyBeforeSave ? "Verify & Save Key" : "Save Gemini Config"}
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {feedback && (
        <div
          className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
            feedback.ok
              ? isDark
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
              : isDark
              ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            {feedback.text}
          </span>
          {feedback.latencyMs != null && (
            <span className="font-mono text-[10px] font-bold">
              {feedback.latencyMs.toFixed(0)} ms
            </span>
          )}
        </div>
      )}
    </div>
  );
}
