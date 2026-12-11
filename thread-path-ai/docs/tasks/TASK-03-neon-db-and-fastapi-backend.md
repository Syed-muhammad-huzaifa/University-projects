# TASK-03: Neon PostgreSQL Schema & FastAPI REST API

- **Phase:** Phase 2/3 — Backend & Persistence
- **Skill:** `.agents/skills/fastapi-neon-backend/SKILL.md`
- **Goal:** Connect FastAPI to Neon PostgreSQL, create ORM tables, implement idempotent factory seeding, and expose deterministic routing & recovery endpoints.

## Deliverables
1. `backend/app/config.py` (reads `DATABASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL`)
2. `backend/app/db/session.py` & `backend/app/db/models.py` (4 tables: `machines`, `transfers`, `production_orders`, `route_runs`)
3. `backend/app/db/seed.py` (idempotent factory seeding & reset)
4. `backend/app/schemas/` & `backend/app/api/routes.py` (health, factory, reset, machine status toggle, compare, recover, history)
5. `backend/app/main.py` (FastAPI app with CORS for Next.js)

## Acceptance Criteria
- Server boots cleanly and connects to Neon PostgreSQL (with local SQLite fallback option for isolated pytest runs).
- `POST /api/factory/reset` populates/resets all 15 nodes and edges.
- `PATCH /api/machines/W2/status` updates `W2` to `down` and persists in Neon DB.
- `POST /api/routes/compare` and `POST /api/routes/recover` save runs into `route_runs` and appear in `GET /api/history`.

## Verification
- Run `pytest backend/tests/test_api.py -v` and verify HTTP status codes and response schemas.
