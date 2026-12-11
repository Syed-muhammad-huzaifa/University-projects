---
name: fastapi-neon-backend
description: >-
  Use this skill when designing Neon PostgreSQL models, seeding textile factory data,
  or building FastAPI REST endpoints in ThreadPath AI.
---

# FastAPI & Neon DB Backend Skill

## Purpose
Provide a clean, reliable FastAPI API backed by Neon PostgreSQL for machine state, routing runs, and breakdown recovery history.

## Procedure
1. **Configure Database (`backend/app/db/session.py`, `models.py`)**:
   - Load `DATABASE_URL` from `.env` via `app/config.py`.
   - Define 4 clean tables: `machines`, `transfers`, `production_orders`, `route_runs` (storing algorithm comparison JSON, chosen route, and recovery events).
2. **Idempotent Seeding (`backend/app/db/seed.py`)**:
   - Seed the standard 5-stage textile factory (Spinning `S1-S2`, Weaving `W1-W4`, Dyeing `D1-D3`, Finishing `F1-F2`, Integrated Dye-Finish `DF1`, Packing `P1-P2`) and directed transfer edges.
   - Ensure `POST /api/factory/reset` restores all machines to `"operational"` and resets demo queues cleanly.
3. **Expose Clean REST Endpoints (`backend/app/api/`)**:
   - `GET /api/health` — DB + API health check
   - `GET /api/factory` — Full graph (machines + transfers)
   - `POST /api/factory/reset` — Reset demo factory state
   - `PATCH /api/machines/{machine_id}/status` — Toggle `operational` / `down`
   - `POST /api/routes/compare` — Run BFS, DFS, UCS, A* and persist run
   - `POST /api/routes/recover` — Simulate breakdown + A* recovery + persist event
   - `POST /api/agents/plan` — Run Planner + Explainer OpenAI Agents
   - `POST /api/agents/recover` — Run Recovery + Explainer OpenAI Agents
   - `GET /api/history` — Recent route & recovery runs
4. **Verify**:
   - Test endpoints via `TestClient` / `httpx` and verify Neon PostgreSQL table creation and seeding.
