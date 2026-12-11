from __future__ import annotations

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.db.models import WorkOrder
from app.db.seed import ensure_seeded, load_factory_graph
from app.engine.algorithms import astar_route
from app.engine.graph import FactoryGraph
from app.engine.models import OptimizationMode
from app.schemas.api import WorkOrderCreateIn, WorkOrderOut
from app.services.routing_service import recover_and_persist

SEED_ORDERS = [
    {
        "order_code": "ORD-1041",
        "client_name": "Sapphire Textile Export",
        "fabric_type": "Export Cotton",
        "fabric_gsm": 180,
        "color_shade": "Optical White",
        "dye_lot_code": "LOT-26-41A",
        "quantity_meters": 5000.0,
        "deadline_hours": 42.0,
        "mode": "balanced",
        "peak_tariff": False,
        "current_step_index": 1,  # Completed START -> S1, currently heading into Weaving (W2)
        "status": "in_progress",
    },
    {
        "order_code": "ORD-1042",
        "client_name": "Crescent Denim Mills",
        "fabric_type": "Indigo Denim",
        "fabric_gsm": 380,
        "color_shade": "Deep Indigo 404",
        "dye_lot_code": "LOT-26-42B",
        "quantity_meters": 6500.0,
        "deadline_hours": 54.0,
        "mode": "fastest",
        "peak_tariff": True,
        "current_step_index": 0,
        "status": "planned",
    },
    {
        "order_code": "ORD-1043",
        "client_name": "Nishat Performance Wear",
        "fabric_type": "Polyester Blend",
        "fabric_gsm": 150,
        "color_shade": "Athletic Slate",
        "dye_lot_code": "LOT-26-43C",
        "quantity_meters": 4000.0,
        "deadline_hours": 38.0,
        "mode": "balanced",
        "peak_tariff": False,
        "current_step_index": 0,
        "status": "planned",
    },
]


def _to_out(row: WorkOrder) -> WorkOrderOut:
    return WorkOrderOut(
        id=row.id,
        order_code=row.order_code,
        client_name=row.client_name,
        fabric_type=row.fabric_type,
        fabric_gsm=row.fabric_gsm,
        color_shade=row.color_shade,
        dye_lot_code=row.dye_lot_code,
        quantity_meters=row.quantity_meters,
        deadline_hours=row.deadline_hours,
        mode=row.mode,  # type: ignore[arg-type]
        peak_tariff=bool(row.peak_tariff),
        status=row.status,
        assigned_path=row.assigned_path or [],
        current_step_index=row.current_step_index,
        total_time_hrs=row.total_time_hrs,
        total_cost_usd=row.total_cost_usd,
        total_energy_kwh=row.total_energy_kwh,
        created_at=row.created_at,
    )


def ensure_default_work_orders(db: Session) -> None:
    existing = db.scalar(select(WorkOrder.id).limit(1))
    if existing is not None:
        return
    for spec in SEED_ORDERS:
        graph = FactoryGraph(
            quantity_meters=spec["quantity_meters"],
            mode=spec["mode"],  # type: ignore[arg-type]
            fabric_type=spec["fabric_type"],
            peak_tariff=spec["peak_tariff"],
        )
        res = astar_route(graph)
        db.add(
            WorkOrder(
                order_code=spec["order_code"],
                client_name=spec["client_name"],
                fabric_type=spec["fabric_type"],
                fabric_gsm=spec["fabric_gsm"],
                color_shade=spec["color_shade"],
                dye_lot_code=spec["dye_lot_code"],
                quantity_meters=spec["quantity_meters"],
                deadline_hours=spec["deadline_hours"],
                mode=spec["mode"],
                peak_tariff=1 if spec["peak_tariff"] else 0,
                status=spec["status"],
                assigned_path=res.path,
                current_step_index=spec["current_step_index"],
                total_time_hrs=res.total_time_hrs,
                total_cost_usd=res.total_cost_usd,
                total_energy_kwh=res.total_energy_kwh,
            )
        )
    db.commit()


def list_work_orders(db: Session) -> list[WorkOrderOut]:
    ensure_seeded(db)
    ensure_default_work_orders(db)
    rows = db.scalars(select(WorkOrder).order_by(desc(WorkOrder.id))).all()
    return [_to_out(r) for r in rows]


def create_work_order(db: Session, payload: WorkOrderCreateIn) -> WorkOrderOut:
    ensure_seeded(db)
    count = len(db.scalars(select(WorkOrder.id)).all())
    code = f"ORD-{1041 + count}"
    graph = load_factory_graph(
        db,
        quantity_meters=payload.quantity_meters,
        mode=payload.mode,
        fabric_type=payload.fabric_type,
        peak_tariff=payload.peak_tariff,
    )
    res = astar_route(graph)
    if not res.found:
        raise ValueError(f"No compatible operational route found for {payload.fabric_type}.")
    lot_code = (payload.dye_lot_code or "").strip() or f"LOT-26-{41 + count}X"
    row = WorkOrder(
        order_code=code,
        client_name=payload.client_name.strip(),
        fabric_type=payload.fabric_type,
        fabric_gsm=payload.fabric_gsm,
        color_shade=payload.color_shade.strip(),
        dye_lot_code=lot_code,
        quantity_meters=payload.quantity_meters,
        deadline_hours=payload.deadline_hours,
        mode=payload.mode,
        peak_tariff=1 if payload.peak_tariff else 0,
        status="planned",
        assigned_path=res.path,
        current_step_index=0,
        total_time_hrs=res.total_time_hrs,
        total_cost_usd=res.total_cost_usd,
        total_energy_kwh=res.total_energy_kwh,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _to_out(row)


def advance_work_order(db: Session, order_id: int) -> WorkOrderOut:
    row = db.get(WorkOrder, order_id)
    if row is None:
        raise KeyError(f"WorkOrder {order_id} not found.")
    path = row.assigned_path or []
    if row.current_step_index < len(path) - 1:
        row.current_step_index += 1
    row.status = "completed" if row.current_step_index >= len(path) - 1 else "in_progress"
    db.commit()
    db.refresh(row)
    return _to_out(row)


def recover_work_order(
    db: Session,
    order_id: int,
    failed_machine_id: str | None = None,
) -> tuple[WorkOrderOut, dict]:
    row = db.get(WorkOrder, order_id)
    if row is None:
        raise KeyError(f"WorkOrder {order_id} not found.")
    path = row.assigned_path or []
    target_fail = failed_machine_id.upper() if failed_machine_id else None
    if not target_fail:
        next_idx = min(row.current_step_index + 1, max(0, len(path) - 2))
        target_fail = path[next_idx] if len(path) > 2 else "W2"

    rec = recover_and_persist(
        db,
        failed_machine_id=target_fail,
        fabric_type=row.fabric_type,
        quantity_meters=row.quantity_meters,
        deadline_hours=row.deadline_hours,
        mode=row.mode,  # type: ignore[arg-type]
        peak_tariff=bool(row.peak_tariff),
        previous_path=path,
        resume_mid_order=True,
    )
    if rec.recovered_result.found:
        row.assigned_path = rec.recovered_result.path
        row.total_time_hrs = rec.recovered_result.total_time_hrs
        row.total_cost_usd = rec.recovered_result.total_cost_usd
        row.total_energy_kwh = rec.recovered_result.total_energy_kwh
        row.status = "recovered"
        if rec.resumed_from_node in rec.recovered_result.path:
            row.current_step_index = rec.recovered_result.path.index(rec.resumed_from_node)
    db.commit()
    db.refresh(row)
    return _to_out(row), rec.model_dump()
