from __future__ import annotations

import json
from dataclasses import dataclass, field

from agents import RunContextWrapper, function_tool
from sqlalchemy.orm import Session

from app.engine.models import OptimizationMode
from app.schemas.api import RouteCompareOut, RouteRecoverOut
from app.services.routing_service import (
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
        {
            "operational_count": snapshot.operational_count,
            "down_count": snapshot.down_count,
            "machines": machines,
        }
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
        natural_prompt=ctx.context.natural_prompt or None,
    )
    ctx.context.latest_compare = result
    return result.model_dump_json()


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
        quantity_meters=quantity_meters,
        deadline_hours=deadline_hours,
        mode=normalized_mode,
    )
    ctx.context.latest_recovery = result
    return result.model_dump_json()
