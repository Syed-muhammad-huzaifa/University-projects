# TASK-08: Live Machine Queue Tuning & Curated Textile Use-Case Scenarios

- **Phase:** Phase 5 — Presentation Upgrades
- **Skill:** `.agents/skills/fastapi-neon-backend/SKILL.md`
- **Goal:** Support live machine telemetry updates (`status` + `queue_wait_hrs`) and curated textile factory demo scenarios (`urgent-cotton-w2`, `eco-linen-cost`, `cascading-outage`, `peak-congestion`).

## Deliverables
1. `PATCH /api/machines/{machine_id}` endpoint to adjust `status` and/or `queue_wait_hrs` in Neon DB.
2. `backend/app/services/scenarios.py` + `GET /api/scenarios` and `POST /api/scenarios/{scenario_id}/apply` endpoints.
3. API tests covering scenario application and queue congestion rerouting.

## Verification
- Applying `peak-congestion` shifts A\* route away from congested `S1`/`W2` onto `S2`/`W4`.
- Applying `cascading-outage` (`W2` + `D3` down) still produces a valid optimal A\* route.
