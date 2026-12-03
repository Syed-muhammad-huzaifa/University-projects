# TASK-04: OpenAI Agents SDK Layer

- **Phase:** Phase 3 — AI Agent Layer
- **Skill:** `.agents/skills/openai-agents-routing/SKILL.md`
- **Goal:** Build the Planner, Recovery, and Explainer agents using `openai-agents` (`@function_tool`, `Agent`, `Runner`) and expose `/api/agents/plan` and `/api/agents/recover`.

## Deliverables
1. `backend/app/agents/tools.py` (`get_factory_snapshot`, `run_algorithm_comparison`, `run_breakdown_recovery`)
2. `backend/app/agents/workflow.py` (`planner_agent`, `recovery_agent`, `explainer_agent`, plus `run_plan_workflow` & `run_recovery_workflow`)
3. `backend/app/api/agents.py` (`POST /api/agents/plan`, `POST /api/agents/recover`)

## Acceptance Criteria
- Agents use real Python search functions as `@function_tool`s (no fabricated numbers).
- Plain-language order (*"5,000m cotton fabric due in 72 hours"*) triggers Planner -> Explainer and returns chosen route + comparison + supervisor brief.
- Breakdown prompt (*"Loom W2 broke down"*) triggers Recovery -> Explainer, marks `W2` down in DB, and returns the A* alternative route + delay avoided.
- Clean HTTP 400/503 guidance if `OPENAI_API_KEY` is missing, without breaking deterministic endpoints.

## Verification
- Run unit tests for agent tool wrappers (`pytest backend/tests/test_agent_tools.py -v`) and verify live agent call if `OPENAI_API_KEY` is configured.
