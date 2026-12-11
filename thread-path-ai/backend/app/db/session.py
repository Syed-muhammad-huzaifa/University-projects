from __future__ import annotations

from collections.abc import Generator
import socket
from urllib.parse import urlparse

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings


class Base(DeclarativeBase):
    pass


def _build_engine(db_url: str):
    if not db_url.startswith("postgresql"):
        raise RuntimeError(
            "ThreadPath AI strictly requires Neon PostgreSQL; SQLite URLs are not permitted."
        )
    connect_args: dict[str, object] = {"connect_timeout": 8}
    host = urlparse(db_url).hostname
    if host:
        try:
            connect_args["hostaddr"] = socket.gethostbyname(host)
        except OSError:
            pass
    return create_engine(
        db_url,
        pool_pre_ping=True,
        pool_recycle=300,
        connect_args=connect_args,
    )


_settings = get_settings()
engine = _build_engine(_settings.normalized_database_url)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a Neon PostgreSQL DB session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_schema_columns(target_engine=engine) -> None:
    """Safely add additive columns to pre-existing Neon PostgreSQL tables."""
    column_defs = [
        ("fabric_gsm", "INTEGER NOT NULL DEFAULT 180"),
        ("color_shade", "VARCHAR(48) NOT NULL DEFAULT 'Optical White'"),
        ("dye_lot_code", "VARCHAR(32) NOT NULL DEFAULT 'LOT-26-101'"),
    ]
    with target_engine.begin() as conn:
        for col_name, col_ddl in column_defs:
            conn.execute(
                text(f"ALTER TABLE work_orders ADD COLUMN IF NOT EXISTS {col_name} {col_ddl}")
            )
