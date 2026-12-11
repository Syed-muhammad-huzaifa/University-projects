from __future__ import annotations

from dataclasses import asdict

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.db.models import Machine, ProductionOrder, RouteRun, Transfer, WorkOrder
from app.db.seed import ensure_seeded, load_factory_graph, set_machine_status_in_db
from app.engine.algorithms import astar_route, compare_all_algorithms
from app.engine.dataset import DEFAULT_MACHINE_BY_ID
from app.engine.models import OptimizationMode, SearchResult
from app.services.factory_cache import get_machines_and_transfers
from app.schemas.api import (
    FactorySnapshotOut,
    MachineOut,
    RouteCompareOut,
    RouteRecoverOut,
    SearchResultOut,
    TransferOut,
)

# Typical manual supervisor reroute downtime (hours) & SLA late-shipment penalty ($/hr)
MANUAL_REROUTE_BASELINE_HRS = 4.5
SLA_PENALTY_USD_PER_HR = 150.0


def _to_result_out(res: SearchResult) -> SearchResultOut:
    return SearchResultOut(**asdict(res))


def _compute_plant_oee(machines) -> float:  # any objects with stage/status/queue_wait_hrs
    physical = [m for m in machines if not m.stage.startswith("virtual")]
    if not physical:
        return 100.0
    operational = sum(1 for m in physical if m.status == "operational")
    availability = operational / len(physical)
    avg_queue = sum(m.queue_wait_hrs for m in physical if m.status == "operational") / max(operational, 1)
    performance = max(0.72, 0.96 - (avg_queue * 0.02))
    quality = 0.985
    return round(availability * performance * quality * 100.0, 1)


def get_factory_snapshot(db: Session) -> FactorySnapshotOut:
    ensure_seeded(db)
    machines, transfers = get_machines_and_transfers(db)
    active_orders = db.scalars(select(WorkOrder).where(WorkOrder.status != "completed")).all()

    orders_by_machine: dict[str, list[str]] = {}
    for ord_row in active_orders:
        path = ord_row.assigned_path or []
        idx = max(0, min(ord_row.current_step_index, len(path)))
        for node_id in path[idx:]:
            if node_id not in {"START", "END"}:
                orders_by_machine.setdefault(node_id, []).append(ord_row.order_code)

    machine_outs = []
    for m in machines:
        defaults = DEFAULT_MACHINE_BY_ID.get(m.id)
        machine_outs.append(
            MachineOut(
                id=m.id,
                name=m.name,
                stage=m.stage,
                status=m.status,  # type: ignore[arg-type]
                base_time_per_1k=m.base_time_per_1k,
                queue_wait_hrs=m.queue_wait_hrs,
                cost_per_1k=m.cost_per_1k,
                pos_x=m.pos_x,
                pos_y=m.pos_y,
                supported_fabrics=list(defaults.supported_fabrics) if defaults else ["all"],
                energy_kwh_per_1k=defaults.energy_kwh_per_1k if defaults else 0.0,
                max_batch_meters=defaults.max_batch_meters if defaults else 20000.0,
                floor_zone=defaults.floor_zone if defaults else "Main Floor",
                gsm_range=defaults.gsm_range if defaults else "100–450 GSM",
                maintenance_hours_left=defaults.maintenance_hours_left if defaults else 48.0,
                active_order_codes=orders_by_machine.get(m.id, []),
            )
        )
    transfer_outs = [
        TransferOut(
            from_id=t.from_machine_id,
            to_id=t.to_machine_id,
            transfer_time_hrs=t.transfer_time_hrs,
            transfer_cost_usd=t.transfer_cost_usd,
        )
        for t in transfers
    ]
    physical = [m for m in machine_outs if not m.stage.startswith("virtual")]
    down_count = sum(1 for m in physical if m.status != "operational")
    return FactorySnapshotOut(
        machines=machine_outs,
        transfers=transfer_outs,
        operational_count=len(physical) - down_count,
        down_count=down_count,
    )


def compare_and_persist(
    db: Session,
    *,
    fabric_type: str = "Cotton",
    quantity_meters: float = 5000.0,
    deadline_hours: float = 72.0,
    mode: OptimizationMode = "balanced",
    peak_tariff: bool = False,
    start_node: str = "START",
    goal_node: str = "END",
    natural_prompt: str | None = None,
    agent_summary: str | None = None,
    persist: bool = True,
) -> RouteCompareOut:
    """Run all four engines. With ``persist=False`` (chat what-ifs) nothing is written to the DB."""
    graph = load_factory_graph(
        db,
        quantity_meters=quantity_meters,
        mode=mode,
        fabric_type=fabric_type,
        peak_tariff=peak_tariff,
    )
    results = compare_all_algorithms(graph, start=start_node, goal=goal_node)
    astar_res = next((r for r in results if r.algorithm == "A*"), results[-1])
    cached_machines, _ = get_machines_and_transfers(db)  # served from memory, no DB round trip

    run_id = 0
    if persist:
        order = ProductionOrder(
            fabric_type=fabric_type,
            quantity_meters=quantity_meters,
            deadline_hours=deadline_hours,
            mode=mode,
            natural_prompt=natural_prompt,
        )
        db.add(order)
        db.flush()

        serialized = [asdict(r) for r in results]
        run = RouteRun(
            order_id=order.id,
            run_type="plan",
            chosen_algorithm="A*" if astar_res.found else "NONE",
            chosen_path=astar_res.path,
            total_time_hrs=astar_res.total_time_hrs,
            total_cost_usd=astar_res.total_cost_usd,
            comparison_results=serialized,
            agent_summary=agent_summary,
        )
        db.add(run)
        db.commit()  # run.id is already populated (expire_on_commit=False), no refresh needed
        run_id = run.id

    return RouteCompareOut(
        run_id=run_id,
        fabric_type=fabric_type,
        quantity_meters=quantity_meters,
        deadline_hours=deadline_hours,
        mode=mode,
        peak_tariff=peak_tariff,
        plant_oee_pct=_compute_plant_oee(cached_machines),
        recommended_algorithm="A*" if astar_res.found else "NONE",
        recommended_path=astar_res.path,
        within_deadline=astar_res.found and astar_res.total_time_hrs <= deadline_hours,
        results=[_to_result_out(r) for r in results],
    )


def recover_and_persist(
    db: Session,
    *,
    failed_machine_id: str,
    fabric_type: str = "Cotton",
    quantity_meters: float = 5000.0,
    deadline_hours: float = 72.0,
    mode: OptimizationMode = "balanced",
    peak_tariff: bool = False,
    previous_path: list[str] | None = None,
    start_node: str = "START",
    resume_mid_order: bool = True,
    agent_summary: str | None = None,
) -> RouteRecoverOut:
    baseline_graph = load_factory_graph(
        db,
        quantity_meters=quantity_meters,
        mode=mode,
        fabric_type=fabric_type,
        peak_tariff=peak_tariff,
    )
    if previous_path:
        prev_path = previous_path
    else:
        baseline_astar = astar_route(baseline_graph, start=start_node, goal="END")
        prev_path = baseline_astar.path

    baseline_time: float | None = None
    baseline_cost: float | None = None
    if len(prev_path) >= 2:
        try:
            baseline_time, baseline_cost, _ = baseline_graph.evaluate_path(prev_path)
        except ValueError:
            baseline_time, baseline_cost = None, None

    updated = set_machine_status_in_db(db, failed_machine_id, "down")
    if updated is None:
        raise KeyError(f"Unknown machine_id: {failed_machine_id}")

    recovered_graph = load_factory_graph(
        db,
        quantity_meters=quantity_meters,
        mode=mode,
        fabric_type=fabric_type,
        peak_tariff=peak_tariff,
    )

    completed_prefix: list[str] = []
    resumed_from = start_node
    recovered_res: SearchResult | None = None

    if resume_mid_order and failed_machine_id in prev_path:
        fail_idx = prev_path.index(failed_machine_id)
        if fail_idx > 0:
            candidate_prefix = prev_path[:fail_idx]
            candidate_resume = candidate_prefix[-1]
            suffix_res = astar_route(recovered_graph, start=candidate_resume, goal="END")
            if suffix_res.found:
                completed_prefix = candidate_prefix
                resumed_from = candidate_resume
                combined_path = [*candidate_prefix[:-1], *suffix_res.path]
                total_t, total_c, total_w, total_e, setups = recovered_graph.evaluate_path_details(
                    combined_path
                )
                recovered_res = SearchResult(
                    algorithm="A*",
                    found=True,
                    path=combined_path,
                    total_time_hrs=total_t,
                    total_cost_usd=total_c,
                    total_weight=total_w,
                    total_energy_kwh=total_e,
                    batch_setups=setups,
                    hops=len(combined_path) - 1,
                    nodes_expanded=suffix_res.nodes_expanded,
                    expansion_order=suffix_res.expansion_order,
                    heuristic_snapshot=suffix_res.heuristic_snapshot,
                    execution_time_ms=suffix_res.execution_time_ms,
                    optimal_for="Mid-order recovery from last completed stage",
                    notes=f"Preserved completed prefix ({' -> '.join(completed_prefix)}) and rerouted from {resumed_from}.",
                )

    if recovered_res is None:
        resumed_from = start_node
        completed_prefix = []
        recovered_res = astar_route(recovered_graph, start=start_node, goal="END")

    time_delta = (
        round(recovered_res.total_time_hrs - baseline_time, 2)
        if recovered_res.found and baseline_time is not None
        else None
    )
    cost_delta = (
        round(recovered_res.total_cost_usd - baseline_cost, 2)
        if recovered_res.found and baseline_cost is not None
        else None
    )

    run = RouteRun(
        run_type="recovery",
        failed_machine_id=failed_machine_id,
        chosen_algorithm="A*",
        chosen_path=recovered_res.path,
        total_time_hrs=recovered_res.total_time_hrs,
        total_cost_usd=recovered_res.total_cost_usd,
        comparison_results=[asdict(recovered_res)],
        recovery_time_ms=recovered_res.execution_time_ms,
        agent_summary=agent_summary,
    )
    db.add(run)
    db.commit()

    delay_avoided = (
        round(max(0.0, MANUAL_REROUTE_BASELINE_HRS - (recovered_res.execution_time_ms / 3_600_000.0)), 2)
        if recovered_res.found
        else 0.0
    )
    sla_saved = round(delay_avoided * SLA_PENALTY_USD_PER_HR, 2)
    cached_machines, _ = get_machines_and_transfers(db)

    return RouteRecoverOut(
        run_id=run.id,
        failed_machine_id=failed_machine_id,
        previous_path=prev_path,
        completed_prefix=completed_prefix,
        resumed_from_node=resumed_from,
        recovered_result=_to_result_out(recovered_res),
        baseline_time_hrs=baseline_time,
        baseline_cost_usd=baseline_cost,
        time_delta_hrs=time_delta,
        cost_delta_usd=cost_delta,
        manual_delay_avoided_hrs=delay_avoided,
        sla_penalty_avoided_usd=sla_saved,
        plant_oee_pct=_compute_plant_oee(cached_machines),
        within_deadline=recovered_res.found and recovered_res.total_time_hrs <= deadline_hours,
    )


def get_recent_runs(db: Session, limit: int = 15) -> list[RouteRun]:
    ensure_seeded(db)
    return list(db.scalars(select(RouteRun).order_by(desc(RouteRun.id)).limit(limit)).all())
