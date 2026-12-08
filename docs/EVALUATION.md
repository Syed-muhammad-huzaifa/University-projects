# ThreadPath AI — Evaluation & Benchmark Results

All benchmarks below were executed using `backend/scripts/benchmark.py` for a **5,000 m Cotton Fabric** order (`balanced` optimization mode).

## 1. Normal Factory Operation (All 14 Machines Operational)
| Algorithm | Route Selected | Total Time | Total Cost | Nodes Expanded | Runtime (ms) | Optimal? |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **BFS** | `START -> S1 -> W4 -> DF1 -> P1 -> END` | 35.35 hrs | \$1,850.00 | 16 | 0.2205 | Fewest stages only (5 hops) |
| **DFS** | `START -> S1 -> W1 -> D1 -> F1 -> P1 -> END` | 41.50 hrs | \$1,425.00 | 7 | 0.2930 | No (first deep path) |
| **UCS** | `START -> S1 -> W2 -> D2 -> F1 -> P1 -> END` | 38.40 hrs | \$1,298.00 | 14 | 0.1220 | Yes (uninformed optimal) |
| **A\*** | `START -> S1 -> W2 -> D2 -> F1 -> P1 -> END` | 38.40 hrs | \$1,298.00 | 12 | 0.2021 | Yes (admissible heuristic, fewer expansions) |

---

## 2. Mid-Order Breakdown Scenario (Rapier Loom `W2` Marked `DOWN`)
| Algorithm | Route Selected | Total Time | Total Cost | Nodes Expanded | Runtime (ms) |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **BFS** | `START -> S1 -> W4 -> DF1 -> P1 -> END` | 35.35 hrs | \$1,850.00 | 15 | 0.0878 |
| **DFS** | `START -> S1 -> W1 -> D1 -> F1 -> P1 -> END` | 41.50 hrs | \$1,425.00 | 7 | 0.2332 |
| **UCS** | `START -> S1 -> W4 -> D3 -> F1 -> P1 -> END` | 40.15 hrs | \$1,327.00 | 13 | 0.2127 |
| **A\*** | `START -> S1 -> W4 -> D3 -> F1 -> P1 -> END` | 40.15 hrs | \$1,327.00 | 12 | 0.2317 |

### Recovery Impact Summary
- **Baseline Optimal Route:** `START -> S1 -> W2 -> D2 -> F1 -> P1 -> END` (38.40 hrs, \$1,298.00)
- **Recovered A\* Route:** `START -> S1 -> W4 -> D3 -> F1 -> P1 -> END` (40.15 hrs, \$1,327.00)
- **Time / Cost Delta:** `+1.75 hrs` / `+$29.00`
- **Recovery Latency:** `0.1481 ms` (sub-millisecond A\* recomputation)
- **Delay Avoided vs. Manual Rerouting:** ~4.5 hrs of supervisor downtime avoided

---

## 3. Automated Test Verification
- `backend`: `pytest -v` — **13/13 tests passed** (`test_graph.py`, `test_algorithms.py`, `test_api.py`, `test_agent_tools.py`), including expansion-trace validation, admissible heuristic verification, mid-order prefix preservation (`START -> S1` -> `W4`), live queue tuning, and curated scenarios.
- `frontend`: `npm run build` — **Next.js 15 production build & TypeScript/ESLint check passed**.
