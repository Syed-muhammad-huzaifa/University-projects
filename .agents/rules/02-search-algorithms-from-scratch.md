# Rule 02: Search Algorithms From Scratch

All graph search algorithms in `backend/app/engine/` MUST be implemented from scratch using standard Python data structures (`collections.deque`, `heapq`, `time.perf_counter`).

## Mandatory Requirements
1. **Do NOT use external graph/pathfinding libraries** (no `networkx`, `scipy.sparse.csgraph`, `ortools`, etc.) for BFS, DFS, UCS, or A*.
2. **All 4 algorithms must share a unified graph representation and return a consistent `SearchResult` schema** containing:
   - `algorithm`: `"BFS" | "DFS" | "UCS" | "A*"`
   - `found`: `bool`
   - `path`: list of node IDs (e.g., `["START", "S1", "W2", "D2", "F1", "P1", "END"]`)
   - `total_time_hrs`: `float`
   - `total_cost_usd`: `float`
   - `total_weight`: `float`
   - `nodes_expanded`: `int`
   - `expansion_order`: `list[str]` (exact order nodes were expanded for trace visualization)
   - `execution_time_ms`: `float`
   - `all_paths_count`: optional `int` (for DFS alternative enumeration)
3. **Admissible Heuristic for A***:
   - `h(node)` must NEVER overestimate the remaining cost to `END` (`h(n) <= h*(n)`).
   - Compute `h(n)` using the minimum possible stage-level remaining cost/time over operational machines so A* remains provably optimal while expanding fewer nodes than UCS.
4. **Breakdown & Mid-Order Recovery**:
   - Any machine whose status is `"down"` or `"maintenance"` MUST be excluded from traversal (`is_operational` check) without mutating the underlying static topology definition.
   - Mid-order recovery preserves completed upstream stages when possible and falls back to `START` only if the upstream node has no healthy downstream route.
5. **Unit tests required**: Every algorithm, heuristic admissibility, expansion trace, and mid-order recovery case must have pytest unit tests.
