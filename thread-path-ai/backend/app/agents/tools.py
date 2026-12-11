from __future__ import annotations

import json
import math
from dataclasses import dataclass, field

from agents import RunContextWrapper, function_tool
from sqlalchemy.orm import Session

from app.currency import pkr_payload
from app.engine.algorithms import astar_route
from app.engine.graph import FactoryGraph
from app.engine.models import OptimizationMode
from app.schemas.api import (
    BottleneckAlertOut,
    PlantDiagnosticsOut,
    RouteCompareOut,
    RouteRecoverOut,
)
from app.services.routing_service import (
    _compute_plant_oee,
    compare_and_persist,
    get_factory_snapshot,
    recover_and_persist,
)


@dataclass
class AgentContext:
    """Shared context passed into OpenAI Agents SDK tool calls."""

    db: Session
    quantity_meters: float = 5000.0
    deadline_hours: float = 72.0
    mode: OptimizationMode = "balanced"
    fabric_type: str = "Cotton"
    natural_prompt: str = ""
    peak_tariff: bool = False
    previous_path: list[str] | None = None
    # Chat what-ifs must not write phantom orders/runs into the audit ledger.
    persist_runs: bool = True
    tool_calls_used: list[str] = field(default_factory=list)
    latest_compare: RouteCompareOut | None = None
    latest_recovery: RouteRecoverOut | None = None


@function_tool
def inspect_factory_status(
    ctx: RunContextWrapper[AgentContext],
    stage_filter: str = "all",
) -> str:
    """
    Return live operational status, queue waits, and costs for all textile machines.

    Args:
        stage_filter: Stage name ('spinning', 'weaving', 'dyeing', 'finishing', 'packing') or 'all'.
    """
    ctx.context.tool_calls_used.append("inspect_factory_status")
    snapshot = get_factory_snapshot(ctx.context.db)
    normalized_filter = stage_filter.strip().lower()
    machines = [
        {
            "id": m.id,
            "name": m.name,
            "stage": m.stage,
            "status": m.status,
            "queue_wait_hrs": m.queue_wait_hrs,
            "cost_per_1k": m.cost_per_1k,
        }
        for m in snapshot.machines
        if not m.stage.startswith("virtual")
        and (normalized_filter in ("", "all") or m.stage == normalized_filter)
    ]
    return json.dumps(
        pkr_payload(
            {
                "operational_count": snapshot.operational_count,
                "down_count": snapshot.down_count,
                "machines": machines,
            }
        )
    )


@function_tool
def compare_routing_algorithms(
    ctx: RunContextWrapper[AgentContext],
    quantity_meters: float,
    deadline_hours: float,
    mode: str = "balanced",
) -> str:
    """
    Run BFS, DFS, UCS, and A* from scratch on the live factory graph and persist the run.

    Args:
        quantity_meters: Order size in meters of fabric (e.g. 5000).
        deadline_hours: Delivery deadline in hours (e.g. 72).
        mode: Optimization mode — 'balanced', 'fastest', or 'cheapest'.
    """
    ctx.context.tool_calls_used.append("compare_routing_algorithms")
    normalized_mode: OptimizationMode = (
        mode if mode in ("balanced", "fastest", "cheapest") else ctx.context.mode
    )  # type: ignore[assignment]
    result = compare_and_persist(
        ctx.context.db,
        fabric_type=ctx.context.fabric_type,
        quantity_meters=quantity_meters,
        deadline_hours=deadline_hours,
        mode=normalized_mode,
        peak_tariff=ctx.context.peak_tariff,
        natural_prompt=ctx.context.natural_prompt or None,
        persist=ctx.context.persist_runs,
    )
    ctx.context.latest_compare = result
    return json.dumps(pkr_payload(result.model_dump()))  # the AI only ever sees rupees


@function_tool
def trigger_breakdown_recovery(
    ctx: RunContextWrapper[AgentContext],
    failed_machine_id: str,
    quantity_meters: float,
    deadline_hours: float,
    mode: str = "balanced",
) -> str:
    """
    Mark a failed machine as DOWN in the database, rerun A* over healthy machines,
    and return the recovered production route with time/cost deltas.
    """
    ctx.context.tool_calls_used.append("trigger_breakdown_recovery")
    normalized_mode: OptimizationMode = (
        mode if mode in ("balanced", "fastest", "cheapest") else ctx.context.mode
    )  # type: ignore[assignment]
    result = recover_and_persist(
        ctx.context.db,
        failed_machine_id=failed_machine_id.upper(),
        fabric_type=ctx.context.fabric_type,
        quantity_meters=quantity_meters,
        deadline_hours=deadline_hours,
        mode=normalized_mode,
        peak_tariff=ctx.context.peak_tariff,
        previous_path=ctx.context.previous_path,
    )
    ctx.context.latest_recovery = result
    return json.dumps(pkr_payload(result.model_dump()))


def compute_plant_diagnostics(
    db: Session,
    *,
    fabric_type: str = "Export Cotton",
    quantity_meters: float = 5000.0,
    mode: OptimizationMode = "balanced",
) -> PlantDiagnosticsOut:
    """Scan live plant machines for outages, preventive service risks, queue spikes, and contention."""
    snapshot = get_factory_snapshot(db)
    oee = _compute_plant_oee(snapshot.machines)
    alerts: list[BottleneckAlertOut] = []
    raw = 0.0
    top_risk_machine: str | None = None

    for m in snapshot.machines:
        if m.stage.startswith("virtual"):
            continue
        if m.status != "operational":
            raw += 45
            top_risk_machine = top_risk_machine or m.id
            alerts.append(
                BottleneckAlertOut(
                    machine_id=m.id,
                    machine_name=m.name,
                    floor_zone=m.floor_zone,
                    severity="critical",
                    category="offline",
                    title=f"{m.id} ({m.name}) is offline ({m.status})",
                    recommendation=f"Keep traffic diverted around {m.id} until maintenance clears.",
                )
            )
        elif m.maintenance_hours_left <= 10.0:
            raw += 18
            if top_risk_machine is None:
                top_risk_machine = m.id
            alerts.append(
                BottleneckAlertOut(
                    machine_id=m.id,
                    machine_name=m.name,
                    floor_zone=m.floor_zone,
                    severity="warning",
                    category="maintenance",
                    title=f"{m.id} preventive service due in {m.maintenance_hours_left:.1f}h",
                    recommendation=f"Pre-route urgent batches via backup units in {m.floor_zone} before service lock.",
                )
            )

        if m.queue_wait_hrs >= 2.0 and m.status == "operational":
            raw += 9
            alerts.append(
                BottleneckAlertOut(
                    machine_id=m.id,
                    machine_name=m.name,
                    floor_zone=m.floor_zone,
                    severity="warning",
                    category="congestion",
                    title=f"Queue bottleneck on {m.id} ({m.queue_wait_hrs:.1f}h wait)",
                    recommendation=f"Divert excess yardage onto parallel {m.stage} units.",
                )
            )

        if len(m.active_order_codes) >= 2 and m.status == "operational":
            raw += 2
            alerts.append(
                BottleneckAlertOut(
                    machine_id=m.id,
                    machine_name=m.name,
                    floor_zone=m.floor_zone,
                    severity="info",
                    category="contention",
                    title=f"{len(m.active_order_codes)} orders scheduled on {m.id} ({', '.join(m.active_order_codes)})",
                    recommendation="Monitor changeover buffer or split non-urgent orders to parallel capacity.",
                )
            )

    # Most severe first so the UI's "top 3" are always the ones that matter.
    severity_rank = {"critical": 0, "warning": 1, "info": 2}
    alerts.sort(key=lambda a: severity_rank[a.severity])

    # Diminishing returns: a handful of info-level notes never saturates the gauge,
    # while real outages push it toward 100 quickly.
    score = int(round(100 * (1 - math.exp(-raw / 70.0)))) if raw else 4
    risk_level = (
        "critical"
        if score >= 75
        else "high"
        if score >= 50
        else "moderate"
        if score >= 25
        else "low"
    )

    bypass_path: list[str] = []
    bypass_time: float | None = None
    bypass_cost: float | None = None
    if top_risk_machine:
        bypass_graph = FactoryGraph.with_down_machines(
            {top_risk_machine},
            quantity_meters=quantity_meters,
            mode=mode,
            fabric_type=fabric_type,
        )
        bypass_res = astar_route(bypass_graph)
        if bypass_res.found:
            bypass_path = bypass_res.path
            bypass_time = bypass_res.total_time_hrs
            bypass_cost = bypass_res.total_cost_usd

    return PlantDiagnosticsOut(
        risk_score=score,
        risk_level=risk_level,  # type: ignore[arg-type]
        plant_oee_pct=oee,
        operational_count=snapshot.operational_count,
        down_count=snapshot.down_count,
        alerts=alerts,
        preemptive_bypass_machine=top_risk_machine,
        preemptive_bypass_path=bypass_path,
        preemptive_time_hrs=bypass_time,
        preemptive_cost_usd=bypass_cost,
    )


@function_tool
def scan_plant_bottlenecks(
    ctx: RunContextWrapper[AgentContext],
    fabric_type: str = "Export Cotton",
) -> str:
    """
    Scan every physical textile machine for preventive maintenance risks, queue delays,
    multi-order contention, and compute a pre-emptive A* bypass route.
    """
    ctx.context.tool_calls_used.append("scan_plant_bottlenecks")
    diag = compute_plant_diagnostics(
        ctx.context.db,
        fabric_type=fabric_type or ctx.context.fabric_type,
        quantity_meters=ctx.context.quantity_meters,
        mode=ctx.context.mode,
    )
    return diag.model_dump_json()
