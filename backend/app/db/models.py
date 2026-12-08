from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Machine(Base):
    __tablename__ = "machines"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    stage: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="operational")
    base_time_per_1k: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    queue_wait_hrs: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    cost_per_1k: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    pos_x: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    pos_y: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class Transfer(Base):
    __tablename__ = "transfers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    from_machine_id: Mapped[str] = mapped_column(
        String(16), ForeignKey("machines.id", ondelete="CASCADE"), nullable=False
    )
    to_machine_id: Mapped[str] = mapped_column(
        String(16), ForeignKey("machines.id", ondelete="CASCADE"), nullable=False
    )
    transfer_time_hrs: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    transfer_cost_usd: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)


class ProductionOrder(Base):
    __tablename__ = "production_orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    fabric_type: Mapped[str] = mapped_column(String(64), nullable=False, default="Cotton")
    quantity_meters: Mapped[float] = mapped_column(Float, nullable=False, default=5000.0)
    deadline_hours: Mapped[float] = mapped_column(Float, nullable=False, default=72.0)
    mode: Mapped[str] = mapped_column(String(24), nullable=False, default="balanced")
    natural_prompt: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class RouteRun(Base):
    __tablename__ = "route_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    order_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("production_orders.id", ondelete="SET NULL"), nullable=True
    )
    run_type: Mapped[str] = mapped_column(String(24), nullable=False, default="plan")
    failed_machine_id: Mapped[str | None] = mapped_column(String(16), nullable=True)
    chosen_algorithm: Mapped[str] = mapped_column(String(16), nullable=False, default="A*")
    chosen_path: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    total_time_hrs: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    total_cost_usd: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    comparison_results: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    agent_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    recovery_time_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="supervisor")
    plant_name: Mapped[str] = mapped_column(
        String(100), nullable=False, default="Lahore Textile Mill · Plant 01"
    )
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class WorkOrder(Base):
    __tablename__ = "work_orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    order_code: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    client_name: Mapped[str] = mapped_column(String(100), nullable=False)
    fabric_type: Mapped[str] = mapped_column(String(64), nullable=False, default="Export Cotton")
    fabric_gsm: Mapped[int] = mapped_column(Integer, nullable=False, default=180)
    color_shade: Mapped[str] = mapped_column(String(48), nullable=False, default="Optical White")
    dye_lot_code: Mapped[str] = mapped_column(String(32), nullable=False, default="LOT-26-101")
    quantity_meters: Mapped[float] = mapped_column(Float, nullable=False, default=5000.0)
    deadline_hours: Mapped[float] = mapped_column(Float, nullable=False, default=42.0)
    mode: Mapped[str] = mapped_column(String(24), nullable=False, default="balanced")
    peak_tariff: Mapped[bool] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="planned")
    assigned_path: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    current_step_index: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_time_hrs: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    total_cost_usd: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    total_energy_kwh: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
