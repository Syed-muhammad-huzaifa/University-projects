from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_ENV = Path(__file__).resolve().parents[1] / ".env"
AVAILABLE_GEMINI_MODELS = (
    "gemini-2.5-flash",
    "gemini-2.5-pro",
    "gemini-2.0-flash",
)


def mask_secret(secret: str) -> str:
    """Return a masked preview of an API key without exposing raw characters."""
    clean = secret.strip()
    if not clean:
        return ""
    if len(clean) <= 8:
        return "•" * len(clean)
    return f"{clean[:4]}••••{clean[-4:]}"


class Settings(BaseSettings):
    """Application settings loaded from environment / .env."""

    model_config = SettingsConfigDict(
        env_file=str(_BACKEND_ENV),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = ""

    # Multi-provider LLM configuration for OpenAI Agents SDK
    llm_provider: str = "auto"  # auto | gemini | groq | openrouter | openai | custom
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"

    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"

    openrouter_api_key: str = ""
    openrouter_model: str = "meta-llama/llama-3.3-70b-instruct:free"

    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"

    llm_base_url: str = ""
    llm_api_key: str = ""
    llm_model: str = ""

    jwt_secret: str = "threadpath-enterprise-dev-secret-2026"
    jwt_exp_hours: int = 24

    cors_origins: str = "http://localhost:3000"

    @property
    def normalized_database_url(self) -> str:
        url = self.database_url.strip()
        if not url or url.startswith("sqlite"):
            raise RuntimeError(
                "Neon PostgreSQL DATABASE_URL is required (SQLite has been removed). "
                "Set DATABASE_URL in backend/.env."
            )
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://") :]
        if url.startswith("postgresql://") and "+psycopg" not in url:
            return "postgresql+psycopg://" + url[len("postgresql://") :]
        return url

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


def _upsert_env_file(env_path: Path, updates: dict[str, str]) -> None:
    """Atomically update or append key=value entries in an .env file cleanly."""
    lines: list[str] = []
    if env_path.exists():
        lines = env_path.read_text(encoding="utf-8").splitlines()

    remaining = dict(updates)
    new_lines: list[str] = []
    for line in lines:
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            new_lines.append(line)
            continue
        key, _ = stripped.split("=", 1)
        clean_key = key.strip()
        if clean_key in remaining:
            new_lines.append(f"{clean_key}={remaining.pop(clean_key)}")
        else:
            new_lines.append(line)

    for key, val in remaining.items():
        new_lines.append(f"{key}={val}")

    try:
        env_path.parent.mkdir(parents=True, exist_ok=True)
        env_path.write_text("\n".join(new_lines) + "\n", encoding="utf-8")
    except OSError:
        # Read-only filesystem in serverless environments (in-memory Settings remains updated)
        pass


def update_runtime_ai_config(
    *,
    gemini_api_key: str | None = None,
    gemini_model: str | None = None,
    clear_key: bool = False,
    persist_env: bool = True,
    env_path: Path | None = None,
) -> Settings:
    """Update live Gemini configuration in Settings, os.environ, and optional .env file."""
    cfg = get_settings()
    env_updates: dict[str, str] = {}

    if clear_key:
        cfg.gemini_api_key = ""
        os.environ["GEMINI_API_KEY"] = ""
        env_updates["GEMINI_API_KEY"] = ""
    elif gemini_api_key is not None and gemini_api_key.strip():
        clean_key = gemini_api_key.strip()
        cfg.gemini_api_key = clean_key
        cfg.llm_provider = "gemini"
        os.environ["GEMINI_API_KEY"] = clean_key
        os.environ["LLM_PROVIDER"] = "gemini"
        env_updates["GEMINI_API_KEY"] = clean_key
        env_updates["LLM_PROVIDER"] = "gemini"

    if gemini_model and gemini_model.strip():
        clean_model = gemini_model.strip()
        cfg.gemini_model = clean_model
        os.environ["GEMINI_MODEL"] = clean_model
        env_updates["GEMINI_MODEL"] = clean_model

    if persist_env and env_updates:
        _upsert_env_file(env_path or _BACKEND_ENV, env_updates)

    return cfg
