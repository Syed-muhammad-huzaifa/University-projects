"""Tiny in-process cache for the machines + transfers tables.

Why: the database lives in a far-away cloud region, so every query costs ~300 ms of network time.
Machines and transfers are read on almost every request but change rarely, so we keep a
plain-data copy in memory and throw it away whenever something writes to those tables
(``invalidate``). A short TTL is a safety net in case another process changes the data.
"""

from __future__ import annotations

import threading
import time
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Machine, Transfer

CACHE_TTL_SECS = 30.0


@dataclass(frozen=True, slots=True)
class MachineSnap:
    id: str
    name: str
    stage: str
    status: str
    base_time_per_1k: float
    queue_wait_hrs: float
    cost_per_1k: float
    pos_x: float
    pos_y: float


@dataclass(frozen=True, slots=True)
class TransferSnap:
    from_machine_id: str
    to_machine_id: str
    transfer_time_hrs: float
    transfer_cost_usd: float


_lock = threading.Lock()
_state: dict[str, object] = {"machines": None, "transfers": None, "at": 0.0}


def invalidate() -> None:
    with _lock:
        _state["machines"] = None
        _state["transfers"] = None
        _state["at"] = 0.0


def get_machines_and_transfers(db: Session) -> tuple[list[MachineSnap], list[TransferSnap]]:
    with _lock:
        fresh = _state["machines"] is not None and (time.monotonic() - float(_state["at"])) < CACHE_TTL_SECS
        if fresh:
            return _state["machines"], _state["transfers"]  # type: ignore[return-value]

    machines = [
        MachineSnap(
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
        for m in db.scalars(select(Machine).order_by(Machine.pos_x, Machine.pos_y)).all()
    ]
    transfers = [
        TransferSnap(t.from_machine_id, t.to_machine_id, t.transfer_time_hrs, t.transfer_cost_usd)
        for t in db.scalars(select(Transfer)).all()
    ]
    with _lock:
        _state["machines"] = machines
        _state["transfers"] = transfers
        _state["at"] = time.monotonic()
    return machines, transfers
