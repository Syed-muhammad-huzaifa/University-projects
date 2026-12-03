from __future__ import annotations

from collections.abc import Generator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings


class Base(DeclarativeBase):
    pass


def _build_engine(db_url: str):
    is_sqlite = db_url.startswith("sqlite")
    connect_args = {"check_same_thread": False} if is_sqlite else {}
    kwargs = {"pool_pre_ping": True, "connect_args": connect_args}
    if not is_sqlite:
        kwargs["pool_recycle"] = 300
    return create_engine(db_url, **kwargs)


_settings = get_settings()
engine = _build_engine(_settings.normalized_database_url)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a DB session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_schema_columns(target_engine=engine) -> None:
    """Safely add additive columns to pre-existing PostgreSQL/SQLite tables."""
    column_defs = [
        ("fabric_gsm", "INTEGER NOT NULL DEFAULT 180"),
        ("color_shade", "VARCHAR(48) NOT NULL DEFAULT 'Optical White'"),
        ("dye_lot_code", "VARCHAR(32) NOT NULL DEFAULT 'LOT-26-101'"),
    ]
    with target_engine.begin() as conn:
        if target_engine.dialect.name == "sqlite":
            existing = {
                row[1]
                for row in conn.execute(text("PRAGMA table_info(work_orders)")).fetchall()
            }
            for col_name, col_ddl in column_defs:
                if col_name not in existing:
                    conn.execute(text(f"ALTER TABLE work_orders ADD COLUMN {col_name} {col_ddl}"))
        else:
            for col_name, col_ddl in column_defs:
                conn.execute(
                    text(f"ALTER TABLE work_orders ADD COLUMN IF NOT EXISTS {col_name} {col_ddl}")
                )
