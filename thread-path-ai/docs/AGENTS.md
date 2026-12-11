# AGENTS.md (Docs Reference)

Canonical reference to root [../AGENTS.md](../AGENTS.md) for the AI-driven development workflow.

## Agent Roles in This Repository
1. **Development Agents** (Antigravity / Claude / Codex): Follow `.agents/rules/*.md`, load `.agents/skills/*/SKILL.md`, and execute `docs/tasks/TASK-01` through `TASK-06` sequentially.
2. **Runtime Product Agents** (inside `backend/app/agents/` via OpenAI Agents SDK):
   - **Planner Agent** — parses plain-language orders and selects optimal routes.
   - **Recovery Agent** — reacts to machine failures, reruns A\*, and computes fallback deltas.
   - **Explainer Agent** — writes concise supervisor reports backed strictly by tool outputs.
