# TASK-07: Search Expansion Trace & Mid-Order Partial-Progress Recovery

- **Phase:** Phase 5 — Presentation Upgrades
- **Skill:** `.agents/skills/graph-search-engine/SKILL.md`
- **Goal:** Add `expansion_order` & `heuristic_snapshot` to `SearchResult`, and implement mid-order partial-progress recovery (`resume_from_node` prefix preservation) in `routing_service.py`.

## Deliverables
1. `SearchResult.expansion_order` & `SearchResult.heuristic_snapshot` in `backend/app/engine/models.py` and `algorithms.py`.
2. Mid-order recovery logic in `backend/app/services/routing_service.py` (preserving completed upstream stages before failed node, with automatic fallback to `START` if upstream has no healthy downstream path).
3. Unit tests in `backend/tests/test_algorithms.py` and `backend/tests/test_api.py`.

## Verification
- `pytest -v` confirms expansion order length matches `nodes_expanded` and mid-order recovery preserves `START -> S1` when `W2` fails.
