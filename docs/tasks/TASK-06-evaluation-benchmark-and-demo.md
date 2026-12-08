# TASK-06: Evaluation Benchmarks & Demo Readiness

- **Phase:** Phase 4 — Evaluation & Final Demo
- **Skill:** `.agents/skills/graph-search-engine/SKILL.md`
- **Goal:** Run reproducible benchmarks across all 5 evaluation metrics from the proposal and provide a single root `README.md` with setup, run, and demo instructions.

## Deliverables
1. `backend/scripts/benchmark.py` — outputs comparison table (cost, time, nodes expanded, runtime ms, recovery latency, delay avoided) across normal and breakdown scenarios.
2. `docs/EVALUATION.md` — recorded benchmark results for the final lab report/presentation.
3. `thread-path/README.md` — concise setup, `.env` guide, and 2-minute live demo script.

## Acceptance Criteria
- All pytest suites pass (`pytest` in `backend/`).
- `npm run build` passes in `frontend/`.
- Benchmark script prints clean metrics matching the proposal's evaluation table.
