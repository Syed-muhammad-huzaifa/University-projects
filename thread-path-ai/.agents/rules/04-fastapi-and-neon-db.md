# Rule 04: FastAPI & Neon PostgreSQL Standards

## Backend Structure (`backend/`)
- Organize cleanly into:
  - `app/main.py` — FastAPI app, CORS, lifespan, router mounting
  - `app/config.py` — Pydantic settings (`DATABASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL`)
  - `app/db/` — SQLAlchemy async/sync engine for Neon PostgreSQL, ORM models, seed script
  - `app/engine/` — Graph builder & BFS/DFS/UCS/A* algorithms
  - `app/agents/` — OpenAI Agents SDK tools and agent definitions
  - `app/api/` — Versioned or clean `/api/...` route modules
  - `app/schemas/` — Pydantic request/response schemas

## Neon DB Guidelines
- Use SSL-compatible PostgreSQL connection string (`postgresql+psycopg://...` or `postgresql://...` with `sslmode=require` as provided by Neon).
- Keep the schema minimal and normalized (4 core tables: `machines`, `transfers`, `production_orders`, `route_runs` / `recovery_events`).
- Provide an idempotent `seed_factory_data()` routine so resetting or initializing the demo factory (`Spinning -> Weaving -> Dyeing -> Finishing -> Packing`) takes one click or one CLI command.
- Always validate inputs with Pydantic and return structured JSON errors (`HTTPException`) on invalid machine IDs or unreachable routes.
