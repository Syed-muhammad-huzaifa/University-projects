import { getStoredSession } from "@/lib/auth";

export type OptimizationMode = "balanced" | "fastest" | "cheapest";
export type MachineStatus = "operational" | "down" | "maintenance";

export interface UserProfile {
  id: number;
  full_name: string;
  email: string;
  role: string;
  plant_name: string;
  created_at: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

export interface Machine {
  id: string;
  name: string;
  stage: string;
  status: MachineStatus;
  base_time_per_1k: number;
  queue_wait_hrs: number;
  cost_per_1k: number;
  pos_x: number;
  pos_y: number;
  supported_fabrics: string[];
  energy_kwh_per_1k: number;
  max_batch_meters: number;
  floor_zone?: string;
  gsm_range?: string;
  maintenance_hours_left?: number;
  active_order_codes?: string[];
}

export interface Transfer {
  from_id: string;
  to_id: string;
  transfer_time_hrs: number;
  transfer_cost_usd: number;
}

export interface FactorySnapshot {
  machines: Machine[];
  transfers: Transfer[];
  operational_count: number;
  down_count: number;
}

export interface SearchResult {
  algorithm: string;
  found: boolean;
  path: string[];
  total_time_hrs: number;
  total_cost_usd: number;
  total_weight: number;
  total_energy_kwh: number;
  batch_setups: number;
  hops: number;
  nodes_expanded: number;
  expansion_order: string[];
  heuristic_snapshot: Record<string, number>;
  execution_time_ms: number;
  all_paths_count: number | null;
  optimal_for: string;
  notes: string;
}

export interface RouteCompareResponse {
  run_id: number;
  fabric_type: string;
  quantity_meters: number;
  deadline_hours: number;
  mode: OptimizationMode;
  peak_tariff: boolean;
  plant_oee_pct: number;
  recommended_algorithm: string;
  recommended_path: string[];
  within_deadline: boolean;
  results: SearchResult[];
}

export interface RouteRecoverResponse {
  run_id: number;
  failed_machine_id: string;
  previous_path: string[];
  completed_prefix: string[];
  resumed_from_node: string;
  recovered_result: SearchResult;
  baseline_time_hrs: number | null;
  baseline_cost_usd: number | null;
  time_delta_hrs: number | null;
  cost_delta_usd: number | null;
  manual_delay_avoided_hrs: number;
  sla_penalty_avoided_usd: number;
  plant_oee_pct: number;
  within_deadline: boolean;
}

export interface WorkOrderItem {
  id: number;
  order_code: string;
  client_name: string;
  fabric_type: string;
  fabric_gsm?: number;
  color_shade?: string;
  dye_lot_code?: string;
  quantity_meters: number;
  deadline_hours: number;
  mode: OptimizationMode;
  peak_tariff: boolean;
  status: string;
  assigned_path: string[];
  current_step_index: number;
  total_time_hrs: number;
  total_cost_usd: number;
  total_energy_kwh: number;
  created_at: string;
}

export interface AgentWorkflowResponse {
  run_id: number | null;
  agent_mode: "openai-agents-sdk" | "deterministic-fallback";
  model_used: string;
  chosen_path: string[];
  total_time_hrs: number;
  total_cost_usd: number;
  comparison_results: SearchResult[];
  supervisor_brief: string;
  tool_calls_used: string[];
  /** Why the live LLM was bypassed (quota, bad key, timeout...); null when the LLM answered. */
  fallback_reason?: string | null;
  /** Full recovery payload returned by /agents/recover (completed prefix, deltas, SLA). */
  recovery?: RouteRecoverResponse | null;
}

export interface BottleneckAlertItem {
  machine_id: string;
  machine_name: string;
  floor_zone: string;
  severity: "critical" | "warning" | "info";
  category: "offline" | "maintenance" | "contention" | "congestion";
  title: string;
  recommendation: string;
}

export interface PlantDiagnosticsResponse {
  risk_score: number;
  risk_level: "low" | "moderate" | "high" | "critical";
  plant_oee_pct: number;
  operational_count: number;
  down_count: number;
  alerts: BottleneckAlertItem[];
  preemptive_bypass_machine: string | null;
  preemptive_bypass_path: string[];
  preemptive_time_hrs: number | null;
  preemptive_cost_usd: number | null;
}

export interface AgentStatusResponse {
  configured_provider: string;
  active_model: string;
  gemini_model?: string;
  gemini_configured: boolean;
  masked_key?: string;
  sdk_ready: boolean;
  available_models?: string[];
}

export interface AgentConfigInput {
  gemini_api_key?: string;
  gemini_model: string;
  verify_connection?: boolean;
  clear_key?: boolean;
}

export interface AgentConfigResponse extends AgentStatusResponse {
  verified: boolean;
  latency_ms: number | null;
  message: string;
}

export interface ChatTurnInput {
  role: "user" | "assistant";
  content: string;
}

export interface AgentActionItem {
  type: "apply_route" | "simulate_breakdown" | "open_algorithms" | "run_planner" | "configure_key";
  label: string;
  machine_id?: string | null;
}

export interface AgentAskResponse {
  agent_mode: "openai-agents-sdk" | "deterministic-fallback";
  model_used: string;
  answer: string;
  intent?: string;
  latency_ms?: number | null;
  tool_calls_used: string[];
  suggested_path: string[];
  suggested_actions?: AgentActionItem[];
  diagnostics: PlantDiagnosticsResponse | null;
  fallback_reason?: string | null;
}

export interface RouteRunHistoryItem {
  id: number;
  run_type: string;
  failed_machine_id: string | null;
  chosen_algorithm: string;
  chosen_path: string[];
  total_time_hrs: number;
  total_cost_usd: number;
  recovery_time_ms: number | null;
  agent_summary: string | null;
  created_at: string;
}

export interface ScenarioItem {
  id: string;
  title: string;
  subtitle: string;
  fabric_type: string;
  quantity_meters: number;
  deadline_hours: number;
  mode: OptimizationMode;
  prompt: string;
  down_machines: string[];
  queue_overrides: Record<string, number>;
}

export interface ScenarioApplyResponse {
  scenario: ScenarioItem;
  factory: FactorySnapshot;
  comparison: RouteCompareResponse;
}

const CONFIGURED_API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getApiBase(): string {
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (
      host &&
      host !== "localhost" &&
      CONFIGURED_API_BASE.includes("localhost")
    ) {
      let port = "8000";
      try {
        port = new URL(CONFIGURED_API_BASE).port || "8000";
      } catch {
        port = "8000";
      }
      return `${window.location.protocol}//${host}:${port}`;
    }
  }
  return CONFIGURED_API_BASE;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const session = getStoredSession();
  const url = `${getApiBase()}${path}`;
  const reqInit: RequestInit = {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
      ...(init?.headers || {}),
    },
    cache: "no-store",
  };

  let res: Response | null = null;
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(url, reqInit);
      break;
    } catch (err) {
      lastErr = err;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 650));
      }
    }
  }

  if (!res) {
    const raw = lastErr instanceof Error ? lastErr.message : String(lastErr);
    if (raw.toLowerCase().includes("failed to fetch")) {
      throw new Error(
        `Could not reach the ThreadPath backend at ${getApiBase()}. Check that it is running, then click Retry.`
      );
    }
    throw new Error(raw);
  }

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`API ${res.status}: ${detail}`);
  }
  return res.json() as Promise<T>;
}

export const threadPathApi = {
  login: (payload: { email: string; password: string }) =>
    apiFetch<AuthTokenResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  register: (payload: {
    full_name: string;
    email: string;
    password: string;
    plant_name: string;
    role: "supervisor" | "operator";
  }) =>
    apiFetch<AuthTokenResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  demoLogin: () => apiFetch<AuthTokenResponse>("/api/auth/demo", { method: "POST" }),
  getMe: () => apiFetch<UserProfile>("/api/auth/me"),
  getFactory: () => apiFetch<FactorySnapshot>("/api/factory"),
  resetFactory: () => apiFetch<FactorySnapshot>("/api/factory/reset", { method: "POST" }),
  setMachineStatus: (machineId: string, status: MachineStatus) =>
    apiFetch<Machine>(`/api/machines/${machineId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  updateMachineTelemetry: (
    machineId: string,
    payload: { status?: MachineStatus; queue_wait_hrs?: number }
  ) =>
    apiFetch<Machine>(`/api/machines/${machineId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  getScenarios: () => apiFetch<ScenarioItem[]>("/api/scenarios"),
  applyScenario: (scenarioId: string) =>
    apiFetch<ScenarioApplyResponse>(`/api/scenarios/${scenarioId}/apply`, {
      method: "POST",
    }),
  compareRoutes: (payload: {
    fabric_type: string;
    quantity_meters: number;
    deadline_hours: number;
    mode: OptimizationMode;
    peak_tariff?: boolean;
    /** false = just recalculate for the screen; nothing is saved to the history (faster). */
    persist?: boolean;
  }) =>
    apiFetch<RouteCompareResponse>("/api/routes/compare", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  recoverRoute: (payload: {
    failed_machine_id: string;
    fabric_type?: string;
    quantity_meters: number;
    deadline_hours: number;
    mode: OptimizationMode;
    peak_tariff?: boolean;
    previous_path?: string[];
    resume_mid_order?: boolean;
  }) =>
    apiFetch<RouteRecoverResponse>("/api/routes/recover", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getOrders: () => apiFetch<WorkOrderItem[]>("/api/orders"),
  createOrder: (payload: {
    client_name: string;
    fabric_type: string;
    fabric_gsm?: number;
    color_shade?: string;
    dye_lot_code?: string;
    quantity_meters: number;
    deadline_hours: number;
    mode: OptimizationMode;
    peak_tariff: boolean;
  }) =>
    apiFetch<WorkOrderItem>("/api/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  advanceOrder: (orderId: number) =>
    apiFetch<WorkOrderItem>(`/api/orders/${orderId}/advance`, { method: "POST" }),
  recoverOrder: (orderId: number, failedMachineId?: string) =>
    apiFetch<{ order: WorkOrderItem; recovery: RouteRecoverResponse }>(
      `/api/orders/${orderId}/recover`,
      {
        method: "POST",
        body: JSON.stringify({ failed_machine_id: failedMachineId ?? null }),
      }
    ),
  agentPlan: (payload: {
    prompt: string;
    fabric_type: string;
    quantity_meters: number;
    deadline_hours: number;
    mode: OptimizationMode;
  }) =>
    apiFetch<AgentWorkflowResponse>("/api/agents/plan", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  agentRecover: (payload: {
    prompt: string;
    failed_machine_id: string;
    fabric_type: string;
    peak_tariff?: boolean;
    quantity_meters: number;
    deadline_hours: number;
    mode: OptimizationMode;
    previous_path?: string[];
  }) =>
    apiFetch<AgentWorkflowResponse>("/api/agents/recover", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getAgentStatus: () => apiFetch<AgentStatusResponse>("/api/agents/status"),
  getAgentConfig: () => apiFetch<AgentStatusResponse>("/api/agents/config"),
  saveAgentConfig: (payload: AgentConfigInput) =>
    apiFetch<AgentConfigResponse>("/api/agents/config", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getDiagnostics: (params?: {
    fabric_type?: string;
    quantity_meters?: number;
    mode?: OptimizationMode;
  }) => {
    const q = new URLSearchParams();
    if (params?.fabric_type) q.set("fabric_type", params.fabric_type);
    if (params?.quantity_meters) q.set("quantity_meters", String(params.quantity_meters));
    if (params?.mode) q.set("mode", params.mode);
    const qs = q.toString();
    return apiFetch<PlantDiagnosticsResponse>(`/api/agents/diagnostics${qs ? `?${qs}` : ""}`);
  },
  askAgentCopilot: (payload: {
    question: string;
    fabric_type: string;
    quantity_meters: number;
    deadline_hours: number;
    mode: OptimizationMode;
    history?: ChatTurnInput[];
  }) =>
    apiFetch<AgentAskResponse>("/api/agents/ask", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getHistory: (limit = 10) => apiFetch<RouteRunHistoryItem[]>(`/api/history?limit=${limit}`),
};
