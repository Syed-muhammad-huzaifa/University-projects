# CLAUDE.md — ThreadPath AI

## Project Overview
**ThreadPath AI** is an AI Lab project: *Intelligent Textile Production Routing & Recovery System*.
It models a textile factory as a weighted directed graph, compares 4 from-scratch search algorithms (BFS, DFS, UCS, A*), persists live state in **Neon PostgreSQL**, orchestrates **Planner / Recovery / Explainer** agents via the **OpenAI Agents SDK**, and presents a live recovery dashboard in **Next.js**.

## Essential Reading (In Order)
1. [docs/PRD.md](./docs/PRD.md) — Product scope, problem statement, evaluation metrics
2. [docs/DMD.md](./docs/DMD.md) — Graph math, admissible heuristic, Neon DB schema, API & agent architecture
3. [docs/tasks/README.md](./docs/tasks/README.md) — Step-by-step task list (`TASK-01` to `TASK-06`)
4. `.agents/rules/` — Mandatory architectural and coding rules
5. `.agents/skills/` — Domain runbooks to follow per task

## Key Commands
- **Backend tests:** `cd backend && pytest -v`
- **Backend dev server:** `cd backend && uvicorn app.main:app --reload --port 8000`
- **Frontend build/dev:** `cd frontend && npm run build` / `npm run dev`

## Core Constraints
- Implement BFS, DFS, UCS, and A* strictly from scratch (`deque`, `heapq`) — no external graph libraries.
- Never hardcode `OPENAI_API_KEY` or `DATABASE_URL`; read from `.env`.
- Work task-by-task via `docs/tasks/` and keep the implementation clean, simple, and demo-ready.
