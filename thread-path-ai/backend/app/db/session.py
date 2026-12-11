from __future__ import annotations

import logging
import socket
import threading
import time
from collections.abc import Generator
from urllib.parse import urlparse

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings

log = logging.getLogger("threadpath.db")


class Base(DeclarativeBase):
    pass


def _build_engine(db_url: str):
    if not db_url.startswith("postgresql"):
        raise RuntimeError(
            "ThreadPath AI strictly requires Neon PostgreSQL; SQLite URLs are not permitted."
        )
    connect_args: dict[str, object] = {
        "connect_timeout": 8,
        # TCP keep-alives stop the cloud pooler from silently dropping idle sockets.
        "keepalives": 1,
        "keepalives_idle": 30,
        "keepalives_interval": 10,
        "keepalives_count": 3,
    }
    host = urlparse(db_url).hostname
    if host:
        try:
            connect_args["hostaddr"] = socket.gethostbyname(host)
        except OSError:
            pass
    return create_engine(
        db_url,
        # Every ping costs one network round trip (~300 ms to a far-away Neon region),
        # so we do not ping on each checkout. Instead we recycle connections before the pooler
        # drops them and keep them warm with a background ping (see start_keepalive).
        pool_pre_ping=False,
        pool_recycle=240,
        pool_size=5,
        max_overflow=5,
        pool_use_lifo=True,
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


def warm_pool(connections: int = 3) -> None:
    """Open a few connections at startup so the first user request does not pay ~4 s to connect."""
    started = time.perf_counter()
    conns = []
    try:
        for _ in range(connections):
            conn = engine.connect()
            conn.execute(text("SELECT 1"))
            conns.append(conn)
    finally:
        for conn in conns:
            conn.close()
    log.info("DB pool warmed (%d connections) in %.0f ms", connections, (time.perf_counter() - started) * 1000)


def start_keepalive(interval_secs: int = 120) -> threading.Event:
    """Ping the DB every couple of minutes so idle connections are never dropped."""
    stop = threading.Event()

    def _loop() -> None:
        while not stop.wait(interval_secs):
            try:
                with engine.connect() as conn:
                    conn.execute(text("SELECT 1"))
            except Exception as exc:  # noqa: BLE001 - keep-alive must never crash the app
                log.warning("DB keep-alive ping failed: %s", exc)

    threading.Thread(target=_loop, name="db-keepalive", daemon=True).start()
    return stop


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
