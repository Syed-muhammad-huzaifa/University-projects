from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.agents import router as agents_router
from app.api.auth import router as auth_router
from app.api.orders import router as orders_router
from app.api.routes import router as factory_router
from app.config import get_settings
from app.db.seed import ensure_seeded
from app.db.session import (
    Base,
    SessionLocal,
    engine,
    ensure_schema_columns,
    start_keepalive,
    warm_pool,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_schema_columns(engine)
    with SessionLocal() as db:
        ensure_seeded(db)
    warm_pool()
    stop_keepalive = start_keepalive()
    yield
    stop_keepalive.set()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="ThreadPath AI",
        description="Intelligent Textile Production Routing & Recovery System",
        version="1.0.0",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$|^https://[\w.-]+\.(vercel\.app|onrender\.com|up\.railway\.app)$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(auth_router)
    app.include_router(orders_router)
    app.include_router(factory_router)
    app.include_router(agents_router)
    return app


app = create_app()
