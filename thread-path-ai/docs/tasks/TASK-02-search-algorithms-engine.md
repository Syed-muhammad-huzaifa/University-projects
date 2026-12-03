# TASK-02: BFS, DFS, UCS & A* Search Engine

- **Phase:** Phase 2 — Search Engine
- **Skill:** `.agents/skills/graph-search-engine/SKILL.md`
- **Goal:** Implement BFS, DFS, Uniform Cost Search, and A* completely from scratch using `collections.deque`, `heapq`, and `time.perf_counter`, plus the admissible heuristic `h(n)`.

## Deliverables
1. `backend/app/engine/algorithms.py` implementing:
   - `bfs_route(graph, start, goal)`
   - `dfs_route(graph, start, goal)` (also computes feasible alternative path count)
   - `ucs_route(graph, start, goal)`
   - `astar_route(graph, start, goal)`
   - `compare_all_algorithms(graph, start, goal)`
2. `backend/tests/test_algorithms.py`

## Acceptance Criteria
- BFS finds the fewest-hop route (e.g., utilizing `DF1`).
- DFS finds a valid feasible path and counts all feasible alternatives.
- UCS and A* both find the exact optimal lowest-weight path (`W2` when operational; `W4` or `W1` when `W2` is down).
- A* expands `<=` nodes compared to UCS, proving heuristic effectiveness & admissibility (`h(n) <= h*(n)`).
- Graceful handling (`found=False`) if an entire stage is offline.

## Verification
- Run `pytest backend/tests/test_algorithms.py -v` and confirm 100% pass.
