# TASK-01: Factory Graph Model & Dataset Design

- **Phase:** Phase 1 — Research & Data
- **Skill:** `.agents/skills/graph-search-engine/SKILL.md`
- **Goal:** Scaffold `backend/` and define the canonical textile factory dataset (13 machines + `START`/`END`, directed transfer edges, weight calculation, and stage metadata).

## Deliverables
1. `backend/requirements.txt` and `backend/.env.example`
2. `backend/app/engine/models.py` (clean dataclasses / Pydantic types for `MachineNode`, `TransferEdge`, `SearchResult`)
3. `backend/app/engine/dataset.py` (default factory machines and edges matching `docs/DMD.md`)
4. `backend/app/engine/graph.py` (`FactoryGraph` builder with operational filtering and weight calculation for `balanced`, `fastest`, `cheapest`)

## Acceptance Criteria
- Graph builds cleanly from dataset with 15 nodes (13 machines + `START`, `END`).
- Marking `W2` as `down` removes `W2` from valid transitions without modifying the static template.
- Weight formula scales accurately with `quantity_meters`.

## Verification
- Run `pytest backend/tests/test_graph.py` and confirm all assertions pass.
