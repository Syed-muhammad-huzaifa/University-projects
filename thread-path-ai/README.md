# ThreadPath AI

**Intelligent Textile Production Routing & Recovery System** — AI Lab Project.

**Team:** Shuja Shamim (`CSC-25F-074`), Syed Muhammad Huzaifa (`CSC-25F-075`), Aseem Raheem (`CSC-25F-059`), Abdullah Qureshi (`CSC-25F-045`).

---

## Architecture & AI-Driven Structure

- **`.agents/rules/`** — Project rules (scope, from-scratch search, OpenAI Agents SDK, Neon DB, Next.js, task workflow)
- **`.agents/skills/`** — Specialized skills for search engine, backend/Neon, AI agents, and dashboard UI
- **`docs/`** — [PRD.md](./docs/PRD.md), [DMD.md](./docs/DMD.md), [EVALUATION.md](./docs/EVALUATION.md), [CLAUDE.md](./docs/CLAUDE.md), [AGENTS.md](./docs/AGENTS.md), and [tasks/](./docs/tasks/README.md)
- **`backend/`** — Python + FastAPI + from-scratch BFS/DFS/UCS/A\* + OpenAI Agents SDK (`Planner`, `Recovery`, `Explainer`) + Neon PostgreSQL
- **`frontend/`** — Next.js App Router + Tailwind CSS presentation dashboard

---

## Quick Start

### 1. Backend (FastAPI + Neon PostgreSQL + OpenAI Agents SDK)
```bash
cd backend
cp .env.example .env
# Edit .env with your Neon DATABASE_URL and GEMINI_API_KEY (free tier) or GROQ_API_KEY / OPENROUTER_API_KEY / OPENAI_API_KEY
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

Run tests & benchmarks:
```bash
cd backend
.\.venv\Scripts\pytest -v
.\.venv\Scripts\python scripts\benchmark.py
```

### 2. Frontend (Next.js Dashboard)
```bash
cd frontend
cp .env.local.example .env.local
npm run dev
```

Open `http://localhost:3000` (Landing Page), `/login` (or one-click Demo Supervisor: `supervisor@threadpath.ai` / `ThreadPath@2026`), and `/dashboard` (Enterprise Console).

---

## 3-Minute Presentation Demo Script
1. **Scenario 1 (Urgent Export Cotton):** Click **1. Urgent Export Cotton** -> click **Plan with AI Agents**. Show KPI strip (`38.40h` ahead of `42h` cutoff, `\$1,298`), BFS vs UCS vs A\* comparison bars, and the **Search Expansion Trace** proving A\* expands `12` nodes vs UCS `14`.
2. **Mid-Order Breakdown Recovery:** Click **Simulate Loom W2 Breakdown** (or click `W2` on the SVG map). **Recovery Agent** marks `W2` down in Neon DB, preserves the completed `START -> S1` prefix, reruns A\* from `S1` to `W4 -> D3 -> F1 -> P1 -> END` in `< 1 ms`, and generates an exportable Markdown Shift Report.
3. **Congestion & Cascading Resilience:** Click **4. Peak Shift Congestion** to show live queue delays (`S1: 6.5h`, `W2: 7.0h`) shifting the route onto `S2 -> W4`, or click any node to adjust its queue slider live in the **Machine Inspector**.
4. **Eco-Cost & Multi-Failure:** Showcase **2. Eco-Batch Linen** (cheapest mode vs BFS `DF1` shortcut) and **3. Cascading Multi-Failure** (`W2` + `D3` offline simultaneously).
