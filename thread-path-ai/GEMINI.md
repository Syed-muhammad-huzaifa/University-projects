# GEMINI.md — ThreadPath AI

Workspace instructions for Antigravity / Gemini agents working inside `thread-path`.

- Always follow the rules in `.agents/rules/` and load the appropriate skill from `.agents/skills/` before implementing a task.
- Consult `docs/PRD.md`, `docs/DMD.md`, and `docs/tasks/README.md` as the single source of truth for scope, graph weights, DB schema, and endpoints.
- Keep code modular, simple, and directly aligned with the AI Lab project deliverables (4 from-scratch search algorithms, 3 OpenAI Agents SDK agents, Neon PostgreSQL persistence, and Next.js dashboard).
