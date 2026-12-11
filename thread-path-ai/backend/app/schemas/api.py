from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

OptimizationMode = Literal["balanced", "fastest", "cheapest"]
MachineStatus = Literal["operational", "down", "maintenance"]


class MachineOut(BaseModel):
    id: str
    name: str
    stage: str
    status: MachineStatus
    base_time_per_1k: float
    queue_wait_hrs: float
    cost_per_1k: float
    pos_x: int
    pos_y: int
    supported_fabrics: list[str] = Field(default_factory=lambda: ["all"])
    energy_kwh_per_1k: float = 0.0
    max_batch_meters: float = 20000.0
    floor_zone: str = "Main Floor"
    gsm_range: str = "100–450 GSM"
    maintenance_hours_left: float = 48.0
    active_order_codes: list[str] = Field(default_factory=list)


class TransferOut(BaseModel):
    from_id: str
    to_id: str
    transfer_time_hrs: float
    transfer_cost_usd: float


class FactorySnapshotOut(BaseModel):
    machines: list[MachineOut]
    transfers: list[TransferOut]
    operational_count: int
    down_count: int


class MachineStatusUpdateIn(BaseModel):
    status: MachineStatus


class MachineTelemetryUpdateIn(BaseModel):
    status: MachineStatus | None = None
    queue_wait_hrs: float | None = Field(default=None, ge=0.0, le=24.0)


class SearchResultOut(BaseModel):
    algorithm: str
    found: bool
    path: list[str]
    total_time_hrs: float
    total_cost_usd: float
    total_weight: float
    total_energy_kwh: float = 0.0
    batch_setups: int = 0
    hops: int
    nodes_expanded: int
    expansion_order: list[str] = Field(default_factory=list)
    heuristic_snapshot: dict[str, float] = Field(default_factory=dict)
    execution_time_ms: float
    all_paths_count: int | None = None
    optimal_for: str
    notes: str


class RouteCompareIn(BaseModel):
    fabric_type: str = Field(default="Cotton", min_length=1, max_length=64)
    quantity_meters: float = Field(default=5000.0, gt=0, le=100000)
    deadline_hours: float = Field(default=72.0, gt=0)
    mode: OptimizationMode = "balanced"
    peak_tariff: bool = False
    start_node: str = "START"
    goal_node: str = "END"
    # False = "just recalculate for the screen", nothing is saved to history (faster, no clutter).
    persist: bool = True


class RouteCompareOut(BaseModel):
    run_id: int
    fabric_type: str = "Cotton"
    quantity_meters: float
    deadline_hours: float
    mode: OptimizationMode
    peak_tariff: bool = False
    plant_oee_pct: float = 92.0
    recommended_algorithm: str
    recommended_path: list[str]
    within_deadline: bool
    results: list[SearchResultOut]


class RouteRecoverIn(BaseModel):
    failed_machine_id: str = Field(min_length=1, max_length=16)
    fabric_type: str = "Cotton"
    quantity_meters: float = Field(default=5000.0, gt=0, le=100000)
    deadline_hours: float = Field(default=72.0, gt=0)
    mode: OptimizationMode = "balanced"
    peak_tariff: bool = False
    previous_path: list[str] | None = None
    start_node: str = "START"
    resume_mid_order: bool = True


class RouteRecoverOut(BaseModel):
    run_id: int
    failed_machine_id: str
    previous_path: list[str]
    completed_prefix: list[str] = Field(default_factory=list)
    resumed_from_node: str = "START"
    recovered_result: SearchResultOut
    baseline_time_hrs: float | None = None
    baseline_cost_usd: float | None = None
    time_delta_hrs: float | None = None
    cost_delta_usd: float | None = None
    manual_delay_avoided_hrs: float
    sla_penalty_avoided_usd: float = 675.0
    plant_oee_pct: float = 85.0
    within_deadline: bool


class ScenarioOut(BaseModel):
    id: str
    title: str
    subtitle: str
    fabric_type: str
    quantity_meters: float
    deadline_hours: float
    mode: OptimizationMode
    prompt: str
    down_machines: list[str]
    queue_overrides: dict[str, float]


class ScenarioApplyOut(BaseModel):
    scenario: ScenarioOut
    factory: FactorySnapshotOut
    comparison: RouteCompareOut


class AgentPlanIn(BaseModel):
    prompt: str = Field(min_length=3, max_length=1000)
    fabric_type: str = "Cotton"
    quantity_meters: float = Field(default=5000.0, gt=0, le=100000)
    deadline_hours: float = Field(default=72.0, gt=0)
    mode: OptimizationMode = "balanced"


class AgentRecoverIn(BaseModel):
    prompt: str = Field(min_length=3, max_length=1000)
    failed_machine_id: str = Field(default="W2", min_length=1, max_length=16)
    fabric_type: str = "Cotton"
    peak_tariff: bool = False
    quantity_meters: float = Field(default=5000.0, gt=0, le=100000)
    deadline_hours: float = Field(default=72.0, gt=0)
    mode: OptimizationMode = "balanced"
    previous_path: list[str] | None = None


class AgentWorkflowOut(BaseModel):
    run_id: int | None = None
    agent_mode: Literal["openai-agents-sdk", "deterministic-fallback"]
    model_used: str = "deterministic"
    chosen_path: list[str]
    total_time_hrs: float
    total_cost_usd: float
    comparison_results: list[SearchResultOut]
    supervisor_brief: str
    tool_calls_used: list[str]
    # Why the live LLM was bypassed (quota, bad key, timeout...). None when the LLM answered.
    fallback_reason: str | None = None
    # Full recovery payload (completed prefix, deltas, SLA) so the UI needs only one call.
    recovery: RouteRecoverOut | None = None


class BottleneckAlertOut(BaseModel):
    machine_id: str
    machine_name: str
    floor_zone: str
    severity: Literal["critical", "warning", "info"]
    category: Literal["offline", "maintenance", "contention", "congestion"]
    title: str
    recommendation: str


class PlantDiagnosticsOut(BaseModel):
    risk_score: int
    risk_level: Literal["low", "moderate", "high", "critical"]
    plant_oee_pct: float
    operational_count: int
    down_count: int
    alerts: list[BottleneckAlertOut]
    preemptive_bypass_machine: str | None = None
    preemptive_bypass_path: list[str] = Field(default_factory=list)
    preemptive_time_hrs: float | None = None
    preemptive_cost_usd: float | None = None


class AgentStatusOut(BaseModel):
    configured_provider: str
    active_model: str
    gemini_model: str = "gemini-2.5-flash"
    gemini_configured: bool
    masked_key: str = ""
    sdk_ready: bool
    available_models: list[str] = Field(
        default_factory=lambda: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"]
    )


class AgentConfigIn(BaseModel):
    gemini_api_key: str | None = Field(default=None, max_length=256)
    gemini_model: str = Field(default="gemini-2.5-flash", min_length=3, max_length=64)
    verify_connection: bool = True
    clear_key: bool = False


class AgentConfigOut(AgentStatusOut):
    verified: bool = False
    latency_ms: float | None = None
    message: str = ""


class ChatTurnIn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


class AgentActionOut(BaseModel):
    type: Literal[
        "apply_route",
        "simulate_breakdown",
        "open_algorithms",
        "run_planner",
        "configure_key",
    ]
    label: str
    machine_id: str | None = None


class AgentAskIn(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    fabric_type: str = "Export Cotton"
    quantity_meters: float = Field(default=5000.0, gt=0, le=100000)
    deadline_hours: float = Field(default=42.0, gt=0)
    mode: OptimizationMode = "balanced"
    history: list[ChatTurnIn] = Field(default_factory=list)


class AgentAskOut(BaseModel):
    agent_mode: Literal["openai-agents-sdk", "deterministic-fallback"]
    model_used: str
    answer: str
    intent: str = "analysis"
    latency_ms: float | None = None
    tool_calls_used: list[str]
    suggested_path: list[str] = Field(default_factory=list)
    suggested_actions: list[AgentActionOut] = Field(default_factory=list)
    diagnostics: PlantDiagnosticsOut | None = None
    fallback_reason: str | None = None


class RouteRunOut(BaseModel):
    id: int
    run_type: str
    failed_machine_id: str | None
    chosen_algorithm: str
    chosen_path: list[str]
    total_time_hrs: float
    total_cost_usd: float
    recovery_time_ms: float | None
    agent_summary: str | None
    created_at: datetime


class RegisterIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=160)
    password: str = Field(min_length=6, max_length=128)
    plant_name: str = Field(default="Lahore Textile Mill · Plant 01", max_length=100)
    role: Literal["supervisor", "operator"] = "supervisor"


class LoginIn(BaseModel):
    email: str = Field(min_length=5, max_length=160)
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    plant_name: str
    created_at: datetime


class AuthTokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class WorkOrderCreateIn(BaseModel):
    client_name: str = Field(min_length=2, max_length=100)
    fabric_type: str = Field(default="Export Cotton", min_length=2, max_length=64)
    fabric_gsm: int = Field(default=180, ge=60, le=600)
    color_shade: str = Field(default="Optical White", min_length=2, max_length=48)
    dye_lot_code: str | None = Field(default=None, max_length=32)
    quantity_meters: float = Field(default=5000.0, gt=0, le=100000)
    deadline_hours: float = Field(default=48.0, gt=0)
    mode: OptimizationMode = "balanced"
    peak_tariff: bool = False


class WorkOrderOut(BaseModel):
    id: int
    order_code: str
    client_name: str
    fabric_type: str
    fabric_gsm: int = 180
    color_shade: str = "Optical White"
    dye_lot_code: str = "LOT-26-101"
    quantity_meters: float
    deadline_hours: float
    mode: OptimizationMode
    peak_tariff: bool
    status: str
    assigned_path: list[str]
    current_step_index: int
    total_time_hrs: float
    total_cost_usd: float
    total_energy_kwh: float
    created_at: datetime


class WorkOrderRecoverIn(BaseModel):
    failed_machine_id: str | None = None
