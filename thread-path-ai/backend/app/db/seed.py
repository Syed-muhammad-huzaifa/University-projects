from __future__ import annotations

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.db.models import Machine, Transfer
from app.engine.dataset import DEFAULT_MACHINE_BY_ID, DEFAULT_MACHINES, DEFAULT_TRANSFERS
from app.engine.graph import FactoryGraph
from app.engine.models import MachineNode, MachineStatus, OptimizationMode, TransferEdge
from app.services.factory_cache import get_machines_and_transfers, invalidate as invalidate_factory_cache


_SEEDED_VERIFIED = False


def ensure_seeded(db: Session) -> None:
    """Populate machines, transfers, demo supervisor, and default work orders once per process."""
    global _SEEDED_VERIFIED
    if _SEEDED_VERIFIED:
        return
    _SEEDED_VERIFIED = True
    existing = db.scalar(select(Machine.id).limit(1))
    if existing is None:
        reset_factory(db)
    from app.services.auth_service import ensure_demo_user
    from app.services.order_service import ensure_default_work_orders

    ensure_demo_user(db)
    ensure_default_work_orders(db)


def reset_factory(db: Session) -> None:
    """Restore default textile factory machines (all operational) and transfers."""
    db.execute(delete(Transfer))
    db.execute(delete(Machine))
    db.flush()

    for m in DEFAULT_MACHINES:
        db.add(
            Machine(
                id=m.id,
                name=m.name,
                stage=m.stage,
                status=m.status,
                base_time_per_1k=m.base_time_per_1k,
                queue_wait_hrs=m.queue_wait_hrs,
                cost_per_1k=m.cost_per_1k,
                pos_x=m.pos_x,
                pos_y=m.pos_y,
            )
        )
    db.flush()

    for edge in DEFAULT_TRANSFERS:
        db.add(
            Transfer(
                from_machine_id=edge.from_id,
                to_machine_id=edge.to_id,
                transfer_time_hrs=edge.transfer_time_hrs,
                transfer_cost_usd=edge.transfer_cost_usd,
            )
        )
    db.commit()
    invalidate_factory_cache()


def load_factory_graph(
    db: Session,
    quantity_meters: float = 5000.0,
    mode: OptimizationMode = "balanced",
    fabric_type: str = "Cotton",
    peak_tariff: bool = False,
) -> FactoryGraph:
    """Build a live FactoryGraph from current Neon PostgreSQL DB machine states."""
    ensure_seeded(db)
    machine_rows, transfer_rows = get_machines_and_transfers(db)

    nodes = []
    for row in machine_rows:
        defaults = DEFAULT_MACHINE_BY_ID.get(row.id)
        nodes.append(
            MachineNode(
                id=row.id,
                name=row.name,
                stage=row.stage,
                status=row.status,  # type: ignore[arg-type]
                base_time_per_1k=row.base_time_per_1k,
                queue_wait_hrs=row.queue_wait_hrs,
                cost_per_1k=row.cost_per_1k,
                pos_x=row.pos_x,
                pos_y=row.pos_y,
                supported_fabrics=defaults.supported_fabrics if defaults else ("all",),
                energy_kwh_per_1k=defaults.energy_kwh_per_1k if defaults else 0.0,
                max_batch_meters=defaults.max_batch_meters if defaults else 20000.0,
            )
        )
    edges = [
        TransferEdge(
            from_id=row.from_machine_id,
            to_id=row.to_machine_id,
            transfer_time_hrs=row.transfer_time_hrs,
            transfer_cost_usd=row.transfer_cost_usd,
        )
        for row in transfer_rows
    ]
    return FactoryGraph(
        machines=nodes,
        transfers=edges,
        quantity_meters=quantity_meters,
        mode=mode,
        fabric_type=fabric_type,
        peak_tariff=peak_tariff,
    )


def set_machine_status_in_db(db: Session, machine_id: str, status: MachineStatus) -> Machine | None:
    """Update a machine's operational status in the DB."""
    return update_machine_telemetry_in_db(db, machine_id, status=status)


def update_machine_telemetry_in_db(
    db: Session,
    machine_id: str,
    *,
    status: MachineStatus | None = None,
    queue_wait_hrs: float | None = None,
) -> Machine | None:
    """Update a machine's operational status and/or live queue wait in the DB."""
    ensure_seeded(db)
    machine = db.get(Machine, machine_id)
    if machine is None:
        return None
    if status is not None:
        machine.status = status
    if queue_wait_hrs is not None:
        machine.queue_wait_hrs = max(0.0, float(queue_wait_hrs))
    db.commit()
    invalidate_factory_cache()
    return machine
