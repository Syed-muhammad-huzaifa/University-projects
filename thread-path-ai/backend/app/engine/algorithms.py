from __future__ import annotations

import heapq
import time
from collections import deque

from app.engine.graph import TIME_PENALTY_USD_PER_HR, FactoryGraph
from app.engine.models import MachineNode, SearchResult


def _intrinsic_node_weight(graph: FactoryGraph, node: MachineNode) -> float:
    """Lower-bound weight of processing on `node` (excludes queue & transfer)."""
    base_time = node.base_time_per_1k * graph.scale
    base_cost = node.cost_per_1k * graph.scale
    if graph.mode == "fastest":
        return base_time
    if graph.mode == "cheapest":
        return base_cost
    return base_cost + TIME_PENALTY_USD_PER_HR * base_time


def build_stage_heuristic(graph: FactoryGraph, goal: str = "END") -> dict[str, float]:
    """
    Build an admissible & consistent heuristic h(node_id) -> float.

    Each stage's lower-bound cost is the minimum intrinsic processing weight among
    operational machines in that stage (excluding transfer & queue overheads).
    A small reverse Dijkstra over the stage DAG computes the minimum remaining
    stage cost from any node's stage to `goal`'s stage.
    """
    goal_node = graph.nodes.get(goal)
    if goal_node is None:
        return {}

    stage_min_weight: dict[str, float] = {}
    for node in graph.nodes.values():
        if not graph.is_node_available(node.id):
            continue
        w = 0.0 if node.id == goal or node.stage.startswith("virtual") else _intrinsic_node_weight(graph, node)
        if node.stage not in stage_min_weight or w < stage_min_weight[node.stage]:
            stage_min_weight[node.stage] = w

    reverse_stages: dict[str, set[str]] = {}
    for u_id, edges in graph.adjacency.items():
        u = graph.nodes.get(u_id)
        if u is None or not graph.is_node_available(u.id):
            continue
        for edge in edges:
            v = graph.nodes.get(edge.to_id)
            if v is None or not graph.is_node_available(v.id):
                continue
            reverse_stages.setdefault(v.stage, set()).add(u.stage)

    dist: dict[str, float] = {goal_node.stage: 0.0}
    pq: list[tuple[float, str]] = [(0.0, goal_node.stage)]
    while pq:
        d, st = heapq.heappop(pq)
        if d > dist.get(st, float("inf")):
            continue
        step_cost = stage_min_weight.get(st, 0.0)
        for prev_stage in reverse_stages.get(st, set()):
            cand = d + step_cost
            if cand < dist.get(prev_stage, float("inf")):
                dist[prev_stage] = cand
                heapq.heappush(pq, (cand, prev_stage))

    return {
        node_id: dist.get(node.stage, float("inf"))
        for node_id, node in graph.nodes.items()
    }


def bfs_route(graph: FactoryGraph, start: str = "START", goal: str = "END") -> SearchResult:
    """Breadth-First Search: guarantees fewest production stages / transfers."""
    t0 = time.perf_counter()
    if not graph.is_node_available(start) or not graph.is_node_available(goal):
        return SearchResult(
            algorithm="BFS",
            found=False,
            execution_time_ms=round((time.perf_counter() - t0) * 1000, 4),
            optimal_for="Fewest stages / transfers",
            notes="Start or goal node is unavailable.",
        )

    queue: deque[tuple[str, list[str]]] = deque([(start, [start])])
    visited: set[str] = {start}
    expansion_order: list[str] = []

    while queue:
        current, path = queue.popleft()
        expansion_order.append(current)
        if current == goal:
            total_time, total_cost, total_weight, total_energy, batch_setups = graph.evaluate_path_details(path)
            return SearchResult(
                algorithm="BFS",
                found=True,
                path=path,
                total_time_hrs=total_time,
                total_cost_usd=total_cost,
                total_weight=total_weight,
                total_energy_kwh=total_energy,
                batch_setups=batch_setups,
                hops=len(path) - 1,
                nodes_expanded=len(expansion_order),
                expansion_order=expansion_order,
                execution_time_ms=round((time.perf_counter() - t0) * 1000, 4),
                optimal_for="Fewest stages / transfers",
                notes="Explores level by level; ignores edge weights.",
            )

        for edge in graph.neighbors(current):
            if edge.to_id not in visited:
                visited.add(edge.to_id)
                queue.append((edge.to_id, [*path, edge.to_id]))

    return SearchResult(
        algorithm="BFS",
        found=False,
        nodes_expanded=len(expansion_order),
        expansion_order=expansion_order,
        execution_time_ms=round((time.perf_counter() - t0) * 1000, 4),
        optimal_for="Fewest stages / transfers",
        notes="No feasible path found.",
    )


def dfs_route(graph: FactoryGraph, start: str = "START", goal: str = "END") -> SearchResult:
    """Depth-First Search: checks feasibility quickly and counts alternative routes."""
    t0 = time.perf_counter()
    if not graph.is_node_available(start) or not graph.is_node_available(goal):
        return SearchResult(
            algorithm="DFS",
            found=False,
            all_paths_count=0,
            execution_time_ms=round((time.perf_counter() - t0) * 1000, 4),
            optimal_for="Feasibility & path enumeration (non-optimal)",
            notes="Start or goal node is unavailable.",
        )

    first_path: list[str] | None = None
    first_expansion_order: list[str] = []
    running_trace: list[str] = []
    all_paths_count = 0

    def _dfs(current: str, path: list[str], on_path: set[str]) -> None:
        nonlocal first_path, first_expansion_order, all_paths_count
        running_trace.append(current)
        if current == goal:
            all_paths_count += 1
            if first_path is None:
                first_path = list(path)
                first_expansion_order = list(running_trace)
            return

        for edge in graph.neighbors(current):
            nxt = edge.to_id
            if nxt not in on_path:
                on_path.add(nxt)
                path.append(nxt)
                _dfs(nxt, path, on_path)
                path.pop()
                on_path.remove(nxt)

    _dfs(start, [start], {start})
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 4)

    if first_path is None:
        return SearchResult(
            algorithm="DFS",
            found=False,
            nodes_expanded=len(running_trace),
            expansion_order=running_trace,
            all_paths_count=0,
            execution_time_ms=elapsed_ms,
            optimal_for="Feasibility & path enumeration (non-optimal)",
            notes="No feasible path found.",
        )

    total_time, total_cost, total_weight, total_energy, batch_setups = graph.evaluate_path_details(first_path)
    return SearchResult(
        algorithm="DFS",
        found=True,
        path=first_path,
        total_time_hrs=total_time,
        total_cost_usd=total_cost,
        total_weight=total_weight,
        total_energy_kwh=total_energy,
        batch_setups=batch_setups,
        hops=len(first_path) - 1,
        nodes_expanded=len(first_expansion_order),
        expansion_order=first_expansion_order,
        execution_time_ms=elapsed_ms,
        all_paths_count=all_paths_count,
        optimal_for="Feasibility & path enumeration (non-optimal)",
        notes=f"Found {all_paths_count} feasible alternative route(s).",
    )


def ucs_route(graph: FactoryGraph, start: str = "START", goal: str = "END") -> SearchResult:
    """Uniform Cost Search: expands lowest cumulative weight path first (optimal)."""
    t0 = time.perf_counter()
    if not graph.is_node_available(start) or not graph.is_node_available(goal):
        return SearchResult(
            algorithm="UCS",
            found=False,
            execution_time_ms=round((time.perf_counter() - t0) * 1000, 4),
            optimal_for="Lowest weighted cost (uninformed)",
            notes="Start or goal node is unavailable.",
        )

    counter = 0
    pq: list[tuple[float, int, str, list[str]]] = [(0.0, counter, start, [start])]
    best_g: dict[str, float] = {start: 0.0}
    expansion_order: list[str] = []

    while pq:
        g, _, current, path = heapq.heappop(pq)
        if g > best_g.get(current, float("inf")):
            continue
        expansion_order.append(current)

        if current == goal:
            total_time, total_cost, total_weight, total_energy, batch_setups = graph.evaluate_path_details(path)
            return SearchResult(
                algorithm="UCS",
                found=True,
                path=path,
                total_time_hrs=total_time,
                total_cost_usd=total_cost,
                total_weight=total_weight,
                total_energy_kwh=total_energy,
                batch_setups=batch_setups,
                hops=len(path) - 1,
                nodes_expanded=len(expansion_order),
                expansion_order=expansion_order,
                execution_time_ms=round((time.perf_counter() - t0) * 1000, 4),
                optimal_for="Lowest weighted cost (uninformed)",
                notes="Guaranteed optimal; explores uniformly without heuristic guidance.",
            )

        for edge in graph.neighbors(current):
            _, _, step_w = graph.step_metrics(edge)
            cand_g = g + step_w
            if cand_g < best_g.get(edge.to_id, float("inf")):
                best_g[edge.to_id] = cand_g
                counter += 1
                heapq.heappush(pq, (cand_g, counter, edge.to_id, [*path, edge.to_id]))

    return SearchResult(
        algorithm="UCS",
        found=False,
        nodes_expanded=len(expansion_order),
        expansion_order=expansion_order,
        execution_time_ms=round((time.perf_counter() - t0) * 1000, 4),
        optimal_for="Lowest weighted cost (uninformed)",
        notes="No feasible path found.",
    )


def astar_route(graph: FactoryGraph, start: str = "START", goal: str = "END") -> SearchResult:
    """A* Search: uses f(n) = g(n) + h(n) with an admissible stage lower-bound heuristic."""
    t0 = time.perf_counter()
    if not graph.is_node_available(start) or not graph.is_node_available(goal):
        return SearchResult(
            algorithm="A*",
            found=False,
            execution_time_ms=round((time.perf_counter() - t0) * 1000, 4),
            optimal_for="Optimal route & real-time recovery",
            notes="Start or goal node is unavailable.",
        )

    h = build_stage_heuristic(graph, goal=goal)
    h_snapshot = {
        k: round(v, 2)
        for k, v in h.items()
        if v != float("inf") and graph.is_node_available(k)
    }
    start_h = h.get(start, float("inf"))
    if start_h == float("inf"):
        return SearchResult(
            algorithm="A*",
            found=False,
            heuristic_snapshot=h_snapshot,
            execution_time_ms=round((time.perf_counter() - t0) * 1000, 4),
            optimal_for="Optimal route & real-time recovery",
            notes="Goal unreachable from start under current machine availability.",
        )

    counter = 0
    pq: list[tuple[float, float, int, str, list[str]]] = [(start_h, 0.0, counter, start, [start])]
    best_g: dict[str, float] = {start: 0.0}
    expansion_order: list[str] = []

    while pq:
        _, g, _, current, path = heapq.heappop(pq)
        if g > best_g.get(current, float("inf")):
            continue
        expansion_order.append(current)

        if current == goal:
            total_time, total_cost, total_weight, total_energy, batch_setups = graph.evaluate_path_details(path)
            return SearchResult(
                algorithm="A*",
                found=True,
                path=path,
                total_time_hrs=total_time,
                total_cost_usd=total_cost,
                total_weight=total_weight,
                total_energy_kwh=total_energy,
                batch_setups=batch_setups,
                hops=len(path) - 1,
                nodes_expanded=len(expansion_order),
                expansion_order=expansion_order,
                heuristic_snapshot=h_snapshot,
                execution_time_ms=round((time.perf_counter() - t0) * 1000, 4),
                optimal_for="Optimal route & real-time recovery",
                notes="Admissible heuristic guarantees optimality with fewer expansions.",
            )

        for edge in graph.neighbors(current):
            _, _, step_w = graph.step_metrics(edge)
            cand_g = g + step_w
            nxt_h = h.get(edge.to_id, float("inf"))
            if nxt_h == float("inf"):
                continue
            if cand_g < best_g.get(edge.to_id, float("inf")):
                best_g[edge.to_id] = cand_g
                counter += 1
                heapq.heappush(pq, (cand_g + nxt_h, cand_g, counter, edge.to_id, [*path, edge.to_id]))

    return SearchResult(
        algorithm="A*",
        found=False,
        nodes_expanded=len(expansion_order),
        expansion_order=expansion_order,
        heuristic_snapshot=h_snapshot,
        execution_time_ms=round((time.perf_counter() - t0) * 1000, 4),
        optimal_for="Optimal route & real-time recovery",
        notes="No feasible path found.",
    )


def compare_all_algorithms(
    graph: FactoryGraph,
    start: str = "START",
    goal: str = "END",
) -> list[SearchResult]:
    """Run BFS, DFS, UCS, and A* on the same graph snapshot."""
    return [
        bfs_route(graph, start=start, goal=goal),
        dfs_route(graph, start=start, goal=goal),
        ucs_route(graph, start=start, goal=goal),
        astar_route(graph, start=start, goal=goal),
    ]
