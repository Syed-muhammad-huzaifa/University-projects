# AGENTS.md — ThreadPath AI

Universal instructions for all AI coding agents working in `thread-path`.

## AI-Driven Development Protocol
1. **Scope First:** Read `docs/PRD.md` and `docs/DMD.md` before designing or modifying any module.
2. **Rules Enforcement:** Follow all rules in `.agents/rules/`:
   - `01-project-scope-and-simplicity.md`
   - `02-search-algorithms-from-scratch.md`
   - `03-openai-agents-sdk.md`
   - `04-fastapi-and-neon-db.md`
   - `05-nextjs-dashboard.md`
   - `06-task-driven-workflow.md`
3. **Skill Activation:** Before executing a task from `docs/tasks/`, read its corresponding `SKILL.md` in `.agents/skills/`:
   - `graph-search-engine` -> Graph model, BFS/DFS/UCS/A*, benchmarking
   - `fastapi-neon-backend` -> Neon PostgreSQL models, seeding, FastAPI routes
   - `openai-agents-routing` -> OpenAI Agents SDK tools + Planner/Recovery/Explainer
   - `nextjs-factory-dashboard` -> Next.js UI, SVG factory map, recovery simulator
4. **Task Execution:** Complete one task at a time from `docs/tasks/`, run its verification command, and update `docs/tasks/README.md`.

## Tech Stack Summary
- **Backend:** Python 3.11+, FastAPI, Pydantic v2, `openai-agents`
- **Database:** Neon PostgreSQL (SQLAlchemy + `psycopg`)
- **Frontend:** Next.js (App Router, TypeScript, Tailwind CSS)
