"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import {
  Activity,
  Bot,
  Cpu,
  Database,
  Factory,
  HelpCircle,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import {
  AgentBriefPanel,
  type CopilotMessage,
} from "@/components/AgentBriefPanel";
import { AlgorithmComparisonTable } from "@/components/AlgorithmComparisonTable";
import { FactoryGraphMap } from "@/components/FactoryGraphMap";
import { FleetAndAuditView } from "@/components/FleetAndAuditView";
import { KpiStrip } from "@/components/KpiStrip";
import { MachineInspector } from "@/components/MachineInspector";
import { OrderPlannerPanel } from "@/components/OrderPlannerPanel";
import { PlantRiskRadar } from "@/components/PlantRiskRadar";
import { RecoveryAlertCard } from "@/components/RecoveryAlertCard";
import { ScenarioBar } from "@/components/ScenarioBar";
import { SearchPlaybackPanel } from "@/components/SearchPlaybackPanel";
import { WorkOrdersPanel } from "@/components/WorkOrdersPanel";
import {
  type AgentActionItem,
  type AgentStatusResponse,
  type AgentWorkflowResponse,
  type FactorySnapshot,
  type Machine,
  type MachineStatus,
  type OptimizationMode,
  type PlantDiagnosticsResponse,
  type RouteRecoverResponse,
  type RouteRunHistoryItem,
  type ScenarioItem,
  type SearchResult,
  type WorkOrderItem,
  threadPathApi,
} from "@/lib/api";
import { clearSession, getStoredSession, type StoredUser } from "@/lib/auth";

type DashboardTab = "control" | "algorithms" | "agents" | "fleet";

const NAV_ITEMS: {
  id: DashboardTab;
  label: string;
  mobileLabel: string;
  icon: React.ElementType;
}[] = [
  { id: "control", label: "Control Room", mobileLabel: "Floor", icon: Activity },
  { id: "algorithms", label: "Algorithm Lab", mobileLabel: "Compare", icon: Cpu },
  { id: "agents", label: "AI Command Center", mobileLabel: "AI Brief", icon: Bot },
  { id: "fleet", label: "Fleet & Audit Ledger", mobileLabel: "Machines", icon: Database },
];

export default function EnterpriseDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>("control");

  const [factory, setFactory] = useState<FactorySnapshot | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [orders, setOrders] = useState<WorkOrderItem[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<number | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);

  const [fabricType, setFabricType] = useState("Export Cotton");
  const [quantityMeters, setQuantityMeters] = useState(5000);
  const [deadlineHours, setDeadlineHours] = useState(42);
  const [mode, setMode] = useState<OptimizationMode>("balanced");
  const [peakTariff, setPeakTariff] = useState(false);
  const [plantOeePct, setPlantOeePct] = useState(92.0);
  const [prompt, setPrompt] = useState(
    "Route 5,000m export cotton fabric due in 42 hours with balanced cost and time."
  );

  const [activePath, setActivePath] = useState<string[]>([]);
  const [previousPath, setPreviousPath] = useState<string[]>([]);
  const [comparisonResults, setComparisonResults] = useState<SearchResult[]>([]);
  const [recovery, setRecovery] = useState<RouteRecoverResponse | null>(null);
  const [agentOutput, setAgentOutput] = useState<AgentWorkflowResponse | null>(null);
  const [agentStatus, setAgentStatus] = useState<AgentStatusResponse | null>(null);
  const [diagnostics, setDiagnostics] = useState<PlantDiagnosticsResponse | null>(null);
  const [copilotMessages, setCopilotMessages] = useState<CopilotMessage[]>([]);
  const [history, setHistory] = useState<RouteRunHistoryItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(true);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      if (!contentRef.current) return;
      gsap.fromTo(
        contentRef.current,
        { opacity: 0.7, y: 8 },
        { opacity: 1, y: 0, duration: 0.28, ease: "power2.out", clearProps: "transform" }
      );
    });
    return () => mm.revert();
  }, [activeTab]);

  const refreshFactoryOrdersHistory = useCallback(async () => {
    const [snap, hist, ords, diag] = await Promise.all([
      threadPathApi.getFactory(),
      threadPathApi.getHistory(25),
      threadPathApi.getOrders(),
      threadPathApi.getDiagnostics(),
    ]);
    setFactory(snap);
    setHistory(hist);
    setOrders(ords);
    setDiagnostics(diag);
  }, []);

  useEffect(() => {
    const session = getStoredSession();
    if (!session) {
      router.replace("/login");
      return;
    }
    setUser(session.user);
    setAuthChecked(true);

    Promise.all([
      threadPathApi.getMe().then((freshUser) => setUser(freshUser)),
      refreshFactoryOrdersHistory(),
      threadPathApi.getScenarios().then(setScenarios),
      threadPathApi.getAgentConfig().then(setAgentStatus).catch(() => threadPathApi.getAgentStatus().then(setAgentStatus)),
      threadPathApi
        .compareRoutes({
          fabric_type: "Export Cotton",
          quantity_meters: 5000,
          deadline_hours: 42,
          mode: "balanced",
          peak_tariff: false,
        })
        .then((res) => {
          setActivePath(res.recommended_path);
          setComparisonResults(res.results);
          setPlantOeePct(res.plant_oee_pct);
        }),
    ]).catch((err) => {
      const msg = String(err);
      if (msg.includes("API 401")) {
        clearSession();
        router.replace("/login");
        return;
      }
      setError(msg);
    });
  }, [refreshFactoryOrdersHistory, router]);

  const handleLogout = () => {
    clearSession();
    router.push("/login");
  };

  const handleApplyScenario = async (scenarioId: string) => {
    setBusy(true);
    setError(null);
    setRecovery(null);
    setPreviousPath([]);
    setSelectedMachineId(null);
    try {
      const res = await threadPathApi.applyScenario(scenarioId);
      setActiveScenarioId(scenarioId);
      setFabricType(res.scenario.fabric_type);
      setQuantityMeters(res.scenario.quantity_meters);
      setDeadlineHours(res.scenario.deadline_hours);
      setMode(res.scenario.mode);
      setPrompt(res.scenario.prompt);
      setFactory(res.factory);
      setActivePath(res.comparison.recommended_path);
      setComparisonResults(res.comparison.results);
      setPlantOeePct(res.comparison.plant_oee_pct);
      await refreshFactoryOrdersHistory();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSelectOrder = async (ord: WorkOrderItem) => {
    setActiveOrderId(ord.id);
    setFabricType(ord.fabric_type);
    setQuantityMeters(ord.quantity_meters);
    setDeadlineHours(ord.deadline_hours);
    setMode(ord.mode);
    setPeakTariff(ord.peak_tariff);
    setActivePath(ord.assigned_path);
    setRecovery(null);
    setPreviousPath([]);
    setBusy(true);
    try {
      const res = await threadPathApi.compareRoutes({
        fabric_type: ord.fabric_type,
        quantity_meters: ord.quantity_meters,
        deadline_hours: ord.deadline_hours,
        mode: ord.mode,
        peak_tariff: ord.peak_tariff,
      });
      setComparisonResults(res.results);
      setPlantOeePct(res.plant_oee_pct);
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateOrder = async (payload: {
    client_name: string;
    fabric_type: string;
    fabric_gsm?: number;
    color_shade?: string;
    quantity_meters: number;
    deadline_hours: number;
    mode: OptimizationMode;
    peak_tariff: boolean;
  }) => {
    setBusy(true);
    setError(null);
    try {
      const created = await threadPathApi.createOrder(payload);
      await refreshFactoryOrdersHistory();
      await handleSelectOrder(created);
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAdvanceOrder = async (orderId: number) => {
    setBusy(true);
    setError(null);
    try {
      const updated = await threadPathApi.advanceOrder(orderId);
      setActiveOrderId(updated.id);
      setActivePath(updated.assigned_path);
      await refreshFactoryOrdersHistory();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRecoverOrder = async (orderId: number) => {
    setBusy(true);
    setError(null);
    try {
      const res = await threadPathApi.recoverOrder(orderId);
      setActiveOrderId(res.order.id);
      setRecovery(res.recovery);
      setPreviousPath(res.recovery.previous_path);
      setActivePath(res.order.assigned_path);
      setPlantOeePct(res.recovery.plant_oee_pct);
      await refreshFactoryOrdersHistory();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCompare = async () => {
    setBusy(true);
    setError(null);
    setRecovery(null);
    setPreviousPath([]);
    try {
      const res = await threadPathApi.compareRoutes({
        fabric_type: fabricType,
        quantity_meters: quantityMeters,
        deadline_hours: deadlineHours,
        mode,
        peak_tariff: peakTariff,
      });
      setActivePath(res.recommended_path);
      setComparisonResults(res.results);
      setPlantOeePct(res.plant_oee_pct);
      await refreshFactoryOrdersHistory();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAgentPlan = async () => {
    setBusy(true);
    setError(null);
    setRecovery(null);
    setPreviousPath([]);
    try {
      const res = await threadPathApi.agentPlan({
        prompt,
        fabric_type: fabricType,
        quantity_meters: quantityMeters,
        deadline_hours: deadlineHours,
        mode,
      });
      setAgentOutput(res);
      setActivePath(res.chosen_path);
      setComparisonResults(res.comparison_results);
      await refreshFactoryOrdersHistory();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const triggerMachineRecovery = async (machineId: string) => {
    setBusy(true);
    setError(null);
    try {
      const [recRes, agentRes] = await Promise.all([
        threadPathApi.recoverRoute({
          failed_machine_id: machineId,
          fabric_type: fabricType,
          quantity_meters: quantityMeters,
          deadline_hours: deadlineHours,
          mode,
          peak_tariff: peakTariff,
          previous_path: activePath.length ? activePath : undefined,
          resume_mid_order: true,
        }),
        threadPathApi.agentRecover({
          prompt: `Machine ${machineId} broke down mid-order for ${fabricType}, reroute immediately.`,
          failed_machine_id: machineId,
          quantity_meters: quantityMeters,
          deadline_hours: deadlineHours,
          mode,
          previous_path: activePath.length ? activePath : undefined,
        }),
      ]);
      setRecovery(recRes);
      setPreviousPath(recRes.previous_path);
      setActivePath(recRes.recovered_result.path);
      setPlantOeePct(recRes.plant_oee_pct);
      setAgentOutput(agentRes);
      await refreshFactoryOrdersHistory();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateMachine = async (
    machineId: string,
    payload: { status?: MachineStatus; queue_wait_hrs?: number }
  ) => {
    setBusy(true);
    setError(null);
    try {
      await threadPathApi.updateMachineTelemetry(machineId, payload);
      const res = await threadPathApi.compareRoutes({
        fabric_type: fabricType,
        quantity_meters: quantityMeters,
        deadline_hours: deadlineHours,
        mode,
        peak_tariff: peakTariff,
      });
      if (payload.status === "operational") {
        setRecovery(null);
        setPreviousPath([]);
      }
      setActivePath(res.recommended_path);
      setComparisonResults(res.results);
      setPlantOeePct(res.plant_oee_pct);
      await refreshFactoryOrdersHistory();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAskCopilot = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    const historyPayload = copilotMessages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));
    const userMsg: CopilotMessage = {
      id: `usr-${Date.now()}`,
      role: "user",
      content: clean,
    };
    setCopilotMessages((prev) => [...prev, userMsg]);
    setBusy(true);
    setError(null);
    try {
      const res = await threadPathApi.askAgentCopilot({
        question: clean,
        fabric_type: fabricType,
        quantity_meters: quantityMeters,
        deadline_hours: deadlineHours,
        mode,
        history: historyPayload,
      });
      setCopilotMessages((prev) => [
        ...prev,
        {
          id: `ast-${Date.now()}`,
          role: "assistant",
          content: res.answer,
          agentMode: res.agent_mode,
          modelUsed: res.model_used,
          latencyMs: res.latency_ms,
          toolCalls: res.tool_calls_used,
          suggestedPath: res.suggested_path,
          suggestedActions: res.suggested_actions,
        },
      ]);
      if (res.suggested_path.length) setActivePath(res.suggested_path);
      if (res.diagnostics) setDiagnostics(res.diagnostics);
      await refreshFactoryOrdersHistory();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCopilotAction = async (
    action: AgentActionItem,
    suggestedPath?: string[]
  ) => {
    if (action.type === "apply_route") {
      if (suggestedPath?.length) {
        setActivePath(suggestedPath);
      }
      setActiveTab("control");
    } else if (action.type === "simulate_breakdown") {
      setActiveTab("control");
      await triggerMachineRecovery(action.machine_id || "W2");
    } else if (action.type === "open_algorithms") {
      setActiveTab("algorithms");
    }
  };

  const handleReset = async () => {
    setBusy(true);
    setError(null);
    setRecovery(null);
    setPreviousPath([]);
    setActiveScenarioId(null);
    setSelectedMachineId(null);
    try {
      await threadPathApi.resetFactory();
      const res = await threadPathApi.compareRoutes({
        fabric_type: fabricType,
        quantity_meters: quantityMeters,
        deadline_hours: deadlineHours,
        mode,
        peak_tariff: peakTariff,
      });
      setActivePath(res.recommended_path);
      setComparisonResults(res.results);
      setPlantOeePct(res.plant_oee_pct);
      setAgentOutput(null);
      await refreshFactoryOrdersHistory();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F7] text-sm text-slate-600">
        Verifying ThreadPath AI supervisor session...
      </div>
    );
  }

  const selectedMachine: Machine | null =
    factory?.machines.find((m) => m.id === selectedMachineId) || null;

  return (
    <div className="flex min-h-screen bg-[#FAF9F7] text-slate-900">
      {/* Obsidian Enterprise Command Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-white/10 bg-[#080A0F] p-5 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto">
        <div className="space-y-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="rounded-lg bg-[#C2410C] p-2 text-white shadow-sm shadow-orange-950/40">
              <Factory className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono text-sm font-bold tracking-wider text-white">
                THREADPATH.AI
              </div>
              <div className="text-[11px] text-slate-400">Enterprise MES Console</div>
            </div>
          </Link>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition ${
                    isActive
                      ? "bg-[#C2410C] text-white shadow-md shadow-orange-950/40"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Active Gemini AI Engine Card (Click to Manage Key) */}
          <button
            type="button"
            onClick={() => setActiveTab("fleet")}
            className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-left text-xs transition hover:border-orange-400/40 hover:bg-white/10"
          >
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>AI Engine</span>
              <span
                className={`h-2 w-2 rounded-full ${
                  agentStatus?.gemini_configured ? "bg-emerald-400" : "bg-orange-400"
                }`}
              />
            </div>
            <div className="mt-1 font-mono text-[11px] font-semibold text-white">
              {agentStatus?.gemini_configured
                ? agentStatus.active_model
                : "Gemini Ready (Fallback)"}
            </div>
            <div className="mt-0.5 text-[10px] text-orange-300">
              {agentStatus?.gemini_configured
                ? `Key: ${agentStatus.masked_key || "Saved"} · Manage`
                : "Click to set Gemini Key ->"}
            </div>
          </button>

          {factory && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
              <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-200">
                <SlidersHorizontal className="h-3.5 w-3.5 text-orange-400" />
                Plant Telemetry
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Operational</span>
                <span className="font-mono font-bold text-emerald-400">
                  {factory.operational_count}
                </span>
              </div>
              <div className="mt-1 flex justify-between text-slate-400">
                <span>Offline / Fault</span>
                <span className="font-mono font-bold text-rose-400">{factory.down_count}</span>
              </div>
              <div className="mt-1 flex justify-between text-slate-400">
                <span>Plant OEE</span>
                <span className="font-mono font-bold text-orange-400">
                  {plantOeePct.toFixed(1)}%
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3 border-t border-white/10 pt-4 text-xs">
          {user && (
            <div className="rounded-lg border border-white/10 bg-white/5 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                {user.full_name}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-slate-400">{user.email}</div>
              <div className="mt-1.5 inline-block rounded border border-orange-400/30 bg-orange-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-orange-300">
                {user.role}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
              </span>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {user?.plant_name || "Lahore Textile Mill · Plant 01"}
              </span>
            </div>
            <h1 className="text-lg font-bold text-slate-900">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {diagnostics && (
              <button
                type="button"
                onClick={() => setActiveTab("agents")}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold transition ${
                  diagnostics.risk_level === "critical" || diagnostics.risk_level === "high"
                    ? "border-rose-200 bg-rose-50 text-rose-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                <span>Risk {diagnostics.risk_score}/100</span>
                <span className="hidden sm:inline">· {diagnostics.alerts.length} Alerts</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-[#FAF9F7] px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-100"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#C2410C]" />
              <span className="hidden sm:inline">{showGuide ? "Hide Guide" : "Quick Guide"}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-50 lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main
          ref={contentRef}
          className="bg-tech-grid mx-auto w-full max-w-7xl flex-1 space-y-5 p-4 pb-24 sm:p-6 lg:pb-6"
        >
          {error && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  void refreshFactoryOrdersHistory().catch((err) =>
                    setError(err instanceof Error ? err.message : String(err))
                  );
                }}
                className="rounded-md border border-rose-300 bg-white px-2.5 py-1 font-semibold text-rose-800 hover:bg-rose-100"
              >
                Retry
              </button>
            </div>
          )}

          {showGuide && activeTab === "control" && (
            <div className="rounded-xl border border-orange-200/80 bg-white p-3.5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-900">
                  Operator Quick Flow — Simple 3-Step Mill Control
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
                >
                  Dismiss
                </button>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 text-[11px] text-slate-600 sm:grid-cols-3">
                <div className="rounded-lg border border-stone-200 bg-[#FAF9F7] px-3 py-2">
                  <span className="font-mono font-bold text-[#C2410C]">01 · Pick Order:</span>{" "}
                  Select a buyer order below or create a new one with fabric GSM &amp; shade.
                </div>
                <div className="rounded-lg border border-stone-200 bg-[#FAF9F7] px-3 py-2">
                  <span className="font-mono font-bold text-[#C2410C]">02 · Check Floor:</span>{" "}
                  Green highlights show the selected Spinning-to-Packing machines &amp; cost.
                </div>
                <div className="rounded-lg border border-stone-200 bg-[#FAF9F7] px-3 py-2">
                  <span className="font-mono font-bold text-[#C2410C]">03 · Handle Faults:</span>{" "}
                  Tap any machine or click <strong>Fail</strong> to reroute without losing finished steps.
                </div>
              </div>
            </div>
          )}

          <KpiStrip
            results={comparisonResults}
            recovery={recovery}
            deadlineHours={deadlineHours}
            activePath={activePath}
            plantOeePct={plantOeePct}
          />

          {activeTab === "control" && (
            <>
              <WorkOrdersPanel
                orders={orders}
                activeOrderId={activeOrderId}
                busy={busy}
                onSelectOrder={handleSelectOrder}
                onCreateOrder={handleCreateOrder}
                onAdvanceOrder={handleAdvanceOrder}
                onRecoverOrder={handleRecoverOrder}
              />

              <ScenarioBar
                scenarios={scenarios}
                activeScenarioId={activeScenarioId}
                busy={busy}
                onSelectScenario={handleApplyScenario}
              />

              <OrderPlannerPanel
                fabricType={fabricType}
                quantityMeters={quantityMeters}
                deadlineHours={deadlineHours}
                mode={mode}
                peakTariff={peakTariff}
                prompt={prompt}
                busy={busy}
                onChangeFabric={setFabricType}
                onChangeQuantity={setQuantityMeters}
                onChangeDeadline={setDeadlineHours}
                onChangeMode={setMode}
                onChangePeakTariff={setPeakTariff}
                onChangePrompt={setPrompt}
                onRunCompare={handleCompare}
                onRunAgentPlan={handleAgentPlan}
                onSimulateW2Breakdown={() => triggerMachineRecovery("W2")}
                onResetFactory={handleReset}
              />

              <RecoveryAlertCard recovery={recovery} />

              <PlantRiskRadar
                diagnostics={diagnostics}
                busy={busy}
                onSimulatePreemptiveBypass={triggerMachineRecovery}
              />

              <MachineInspector
                machine={selectedMachine}
                busy={busy}
                onClose={() => setSelectedMachineId(null)}
                onApplyQueue={(id, q) => handleUpdateMachine(id, { queue_wait_hrs: q })}
                onTriggerBreakdown={triggerMachineRecovery}
                onRestoreMachine={(id) => handleUpdateMachine(id, { status: "operational" })}
              />

              {factory && (
                <FactoryGraphMap
                  machines={factory.machines}
                  transfers={factory.transfers}
                  activePath={activePath}
                  previousPath={previousPath}
                  fabricType={fabricType}
                  selectedMachineId={selectedMachineId}
                  onSelectMachine={(m) => setSelectedMachineId(m.id)}
                  busy={busy}
                />
              )}
            </>
          )}

          {activeTab === "algorithms" && (
            <>
              <AlgorithmComparisonTable results={comparisonResults} />
              {factory && (
                <SearchPlaybackPanel
                  machines={factory.machines}
                  transfers={factory.transfers}
                  results={comparisonResults}
                />
              )}
            </>
          )}

          {activeTab === "agents" && (
            <>
              <OrderPlannerPanel
                fabricType={fabricType}
                quantityMeters={quantityMeters}
                deadlineHours={deadlineHours}
                mode={mode}
                peakTariff={peakTariff}
                prompt={prompt}
                busy={busy}
                onChangeFabric={setFabricType}
                onChangeQuantity={setQuantityMeters}
                onChangeDeadline={setDeadlineHours}
                onChangeMode={setMode}
                onChangePeakTariff={setPeakTariff}
                onChangePrompt={setPrompt}
                onRunCompare={handleCompare}
                onRunAgentPlan={handleAgentPlan}
                onSimulateW2Breakdown={() => triggerMachineRecovery("W2")}
                onResetFactory={handleReset}
              />
              <RecoveryAlertCard recovery={recovery} />
              <PlantRiskRadar
                diagnostics={diagnostics}
                busy={busy}
                onSimulatePreemptiveBypass={triggerMachineRecovery}
              />
              <AgentBriefPanel
                agentOutput={agentOutput}
                agentStatus={agentStatus}
                messages={copilotMessages}
                history={history}
                busy={busy}
                onAskCopilot={handleAskCopilot}
                onClearChat={() => setCopilotMessages([])}
                onExecuteAction={handleCopilotAction}
                onAgentStatusUpdated={setAgentStatus}
              />
            </>
          )}

          {activeTab === "fleet" && factory && (
            <FleetAndAuditView
              machines={factory.machines}
              history={history}
              agentStatus={agentStatus}
              busy={busy}
              onUpdateMachine={handleUpdateMachine}
              onResetFactory={handleReset}
              onAgentStatusUpdated={setAgentStatus}
            />
          )}
        </main>
      </div>

      {/* Mobile & Tablet Sticky Bottom Navigation */}
      <nav
        aria-label="Mobile dashboard navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-stone-200 bg-white/95 backdrop-blur-md lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={`mob-nav-${item.id}`}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                isActive ? "text-[#C2410C]" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? "text-[#C2410C]" : "text-slate-400"}`} />
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
