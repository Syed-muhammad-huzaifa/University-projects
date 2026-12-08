---
name: graph-search-engine
description: >-
  Use this skill when building, modifying, or testing the textile factory weighted
  graph model and the from-scratch search algorithms (BFS, DFS, Uniform Cost Search,
  and A*) in ThreadPath AI.
---

# Graph Search Engine Skill

## Purpose
Implement and maintain the pure-Python factory routing graph and the 4 search algorithms (`BFS`, `DFS`, `UCS`, `A*`) using only Python standard library structures (`collections.deque`, `heapq`, `time.perf_counter`).

## Procedure
1. **Build the Graph Representation (`backend/app/engine/graph.py`)**:
   - Represent nodes as machines (`START`, Spinning `S*`, Weaving `W*`, Dyeing `D*`, Finishing `F*`, Integrated `DF*`, Packing `P*`, `END`).
   - Represent directed transfer edges `(u -> v)` with `transfer_time_hrs` and `transfer_cost_usd`.
   - Compute step traversal cost dynamically from order quantity (`quantity_meters`) and optimization mode (`balanced`, `fastest`, `cheapest`), skipping any node where `status != "operational"`.
2. **Implement Algorithms (`backend/app/engine/algorithms.py`)**:
   - `bfs_route(graph, start, goal)`: Uses `collections.deque`. Tracks `nodes_expanded` and returns fewest-hop route.
   - `dfs_route(graph, start, goal)`: Explores depth-first for first feasible route and counts/lists alternative feasible routes (with cycle guard).
   - `ucs_route(graph, start, goal, mode)`: Uses `heapq` keyed by `(cumulative_weight, tie_breaker, node, path)`. Guaranteed optimal for non-negative edge weights.
   - `astar_route(graph, start, goal, mode)`: Uses `heapq` keyed by `(g + h, g, tie_breaker, node, path)` where `h(node)` is the precomputed minimum possible remaining cost from `node` to `goal` over operational nodes (reverse Dijkstra / stage lower bound).
3. **Verify Admissibility & Optimality**:
   - Run `pytest` tests verifying:
     - `A*` total weight == `UCS` total weight on operational graphs.
     - `A*` expands `<=` nodes compared to `UCS`.
     - Marking `W2` down removes `W2` from all returned paths and `A*` finds the next optimal path (`W4` or `W1`).
     - When all machines in a stage are down, `found=False` is returned cleanly without infinite loops.
