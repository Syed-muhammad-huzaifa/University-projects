from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.seed import reset_factory, set_machine_status_in_db, update_machine_telemetry_in_db
from app.db.session import get_db
from app.engine.dataset import DEFAULT_MACHINE_BY_ID
from app.schemas.api import (
    FactorySnapshotOut,
    MachineOut,
    MachineStatusUpdateIn,
    MachineTelemetryUpdateIn,
    RouteCompareIn,
    RouteCompareOut,
    RouteRecoverIn,
    RouteRecoverOut,
    RouteRunOut,
    ScenarioApplyOut,
    ScenarioOut,
)
from app.services.routing_service import (
    compare_and_persist,
    get_factory_snapshot,
    get_recent_runs,
    recover_and_persist,
)
from app.services.scenarios import apply_scenario, list_scenarios

router = APIRouter(prefix="/api", tags=["factory-routing"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ok", "service": "ThreadPath AI"}


@router.get("/factory", response_model=FactorySnapshotOut)
def read_factory(db: Session = Depends(get_db)) -> FactorySnapshotOut:
    return get_factory_snapshot(db)


@router.post("/factory/reset", response_model=FactorySnapshotOut)
def reset_factory_endpoint(db: Session = Depends(get_db)) -> FactorySnapshotOut:
    reset_factory(db)
    return get_factory_snapshot(db)


@router.patch("/machines/{machine_id}/status", response_model=MachineOut)
def update_machine_status(
    machine_id: str,
    payload: MachineStatusUpdateIn,
    db: Session = Depends(get_db),
) -> MachineOut:
    if machine_id in {"START", "END"}:
        raise HTTPException(status_code=400, detail="Virtual terminal nodes cannot be taken offline.")
    updated = set_machine_status_in_db(db, machine_id.upper(), payload.status)
    if updated is None:
        raise HTTPException(status_code=404, detail=f"Machine '{machine_id}' not found.")
    defaults = DEFAULT_MACHINE_BY_ID.get(updated.id)
    return MachineOut(
        id=updated.id,
        name=updated.name,
        stage=updated.stage,
        status=updated.status,  # type: ignore[arg-type]
        base_time_per_1k=updated.base_time_per_1k,
        queue_wait_hrs=updated.queue_wait_hrs,
        cost_per_1k=updated.cost_per_1k,
        pos_x=updated.pos_x,
        pos_y=updated.pos_y,
        supported_fabrics=list(defaults.supported_fabrics) if defaults else ["all"],
        energy_kwh_per_1k=defaults.energy_kwh_per_1k if defaults else 0.0,
        max_batch_meters=defaults.max_batch_meters if defaults else 20000.0,
        floor_zone=defaults.floor_zone if defaults else "Main Floor",
        gsm_range=defaults.gsm_range if defaults else "100–450 GSM",
        maintenance_hours_left=defaults.maintenance_hours_left if defaults else 48.0,
    )


@router.patch("/machines/{machine_id}", response_model=MachineOut)
def update_machine_telemetry(
    machine_id: str,
    payload: MachineTelemetryUpdateIn,
    db: Session = Depends(get_db),
) -> MachineOut:
    if machine_id in {"START", "END"}:
        raise HTTPException(status_code=400, detail="Virtual terminal nodes cannot be modified.")
    updated = update_machine_telemetry_in_db(
        db,
        machine_id.upper(),
        status=payload.status,
        queue_wait_hrs=payload.queue_wait_hrs,
    )
    if updated is None:
        raise HTTPException(status_code=404, detail=f"Machine '{machine_id}' not found.")
    defaults = DEFAULT_MACHINE_BY_ID.get(updated.id)
    return MachineOut(
        id=updated.id,
        name=updated.name,
        stage=updated.stage,
        status=updated.status,  # type: ignore[arg-type]
        base_time_per_1k=updated.base_time_per_1k,
        queue_wait_hrs=updated.queue_wait_hrs,
        cost_per_1k=updated.cost_per_1k,
        pos_x=updated.pos_x,
        pos_y=updated.pos_y,
        supported_fabrics=list(defaults.supported_fabrics) if defaults else ["all"],
        energy_kwh_per_1k=defaults.energy_kwh_per_1k if defaults else 0.0,
        max_batch_meters=defaults.max_batch_meters if defaults else 20000.0,
        floor_zone=defaults.floor_zone if defaults else "Main Floor",
        gsm_range=defaults.gsm_range if defaults else "100–450 GSM",
        maintenance_hours_left=defaults.maintenance_hours_left if defaults else 48.0,
    )


@router.get("/scenarios", response_model=list[ScenarioOut])
def read_scenarios() -> list[ScenarioOut]:
    return list_scenarios()


@router.post("/scenarios/{scenario_id}/apply", response_model=ScenarioApplyOut)
def apply_scenario_endpoint(
    scenario_id: str,
    db: Session = Depends(get_db),
) -> ScenarioApplyOut:
    try:
        return apply_scenario(db, scenario_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/routes/compare", response_model=RouteCompareOut)
def compare_routes_endpoint(
    payload: RouteCompareIn,
    db: Session = Depends(get_db),
) -> RouteCompareOut:
    return compare_and_persist(
        db,
        fabric_type=payload.fabric_type,
        quantity_meters=payload.quantity_meters,
        deadline_hours=payload.deadline_hours,
        mode=payload.mode,
        peak_tariff=payload.peak_tariff,
        start_node=payload.start_node,
        goal_node=payload.goal_node,
        persist=payload.persist,
    )


@router.post("/routes/recover", response_model=RouteRecoverOut)
def recover_route_endpoint(
    payload: RouteRecoverIn,
    db: Session = Depends(get_db),
) -> RouteRecoverOut:
    machine_id = payload.failed_machine_id.upper()
    if machine_id in {"START", "END"}:
        raise HTTPException(status_code=400, detail="Virtual terminal nodes cannot fail.")
    try:
        return recover_and_persist(
            db,
            failed_machine_id=machine_id,
            fabric_type=payload.fabric_type,
            quantity_meters=payload.quantity_meters,
            deadline_hours=payload.deadline_hours,
            mode=payload.mode,
            peak_tariff=payload.peak_tariff,
            previous_path=payload.previous_path,
            start_node=payload.start_node,
            resume_mid_order=payload.resume_mid_order,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/history", response_model=list[RouteRunOut])
def read_history(
    limit: int = Query(default=15, ge=1, le=50),
    db: Session = Depends(get_db),
) -> list[RouteRunOut]:
    runs = get_recent_runs(db, limit=limit)
    return [
        RouteRunOut(
            id=r.id,
            run_type=r.run_type,
            failed_machine_id=r.failed_machine_id,
            chosen_algorithm=r.chosen_algorithm,
            chosen_path=r.chosen_path,
            total_time_hrs=r.total_time_hrs,
            total_cost_usd=r.total_cost_usd,
            recovery_time_ms=r.recovery_time_ms,
            agent_summary=r.agent_summary,
            created_at=r.created_at,
        )
        for r in runs
    ]
