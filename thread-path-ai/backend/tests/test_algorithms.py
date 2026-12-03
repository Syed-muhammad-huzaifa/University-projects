from app.engine.algorithms import (
    astar_route,
    bfs_route,
    build_stage_heuristic,
    compare_all_algorithms,
    dfs_route,
    ucs_route,
)
from app.engine.graph import FactoryGraph


def test_bfs_finds_fewest_hops_via_integrated_unit():
    graph = FactoryGraph(quantity_meters=5000.0, mode="balanced")
    res = bfs_route(graph)
    assert res.found is True
    assert "DF1" in res.path
    assert res.hops == 5  # START -> S* -> W4 -> DF1 -> P* -> END


def test_dfs_enumerates_multiple_feasible_paths():
    graph = FactoryGraph(quantity_meters=5000.0, mode="balanced")
    res = dfs_route(graph)
    assert res.found is True
    assert res.all_paths_count is not None and res.all_paths_count > 10


def test_ucs_and_astar_find_same_optimal_route():
    for mode in ("balanced", "fastest", "cheapest"):
        graph = FactoryGraph(quantity_meters=5000.0, mode=mode)
        ucs = ucs_route(graph)
        astar = astar_route(graph)
        assert ucs.found is True and astar.found is True
        assert astar.total_weight == ucs.total_weight
        assert astar.nodes_expanded <= ucs.nodes_expanded


def test_default_optimal_uses_w2_and_recovers_to_w4_on_breakdown():
    healthy = FactoryGraph(quantity_meters=5000.0, mode="balanced")
    plan = astar_route(healthy)
    assert plan.found is True
    assert "W2" in plan.path

    broken = FactoryGraph.with_down_machines({"W2"}, quantity_meters=5000.0, mode="balanced")
    recovery = astar_route(broken)
    assert recovery.found is True
    assert "W2" not in recovery.path
    assert "W4" in recovery.path


def test_heuristic_is_admissible():
    graph = FactoryGraph(quantity_meters=5000.0, mode="balanced")
    h = build_stage_heuristic(graph, goal="END")
    for node_id in graph.nodes:
        if node_id == "END":
            assert h[node_id] == 0.0
            continue
        actual_opt = ucs_route(graph, start=node_id, goal="END")
        if actual_opt.found:
            assert h[node_id] <= actual_opt.total_weight + 1e-6


def test_unreachable_stage_returns_not_found():
    broken = FactoryGraph.with_down_machines({"S1", "S2"}, quantity_meters=5000.0)
    results = compare_all_algorithms(broken)
    assert all(not r.found for r in results)


def test_expansion_order_and_heuristic_snapshot():
    graph = FactoryGraph(quantity_meters=5000.0, mode="balanced")
    results = compare_all_algorithms(graph)
    for res in results:
        assert res.found is True
        assert len(res.expansion_order) == res.nodes_expanded
        assert res.expansion_order[0] == "START"
        assert res.expansion_order[-1] == "END"
    astar = next(r for r in results if r.algorithm == "A*")
    assert "S1" in astar.heuristic_snapshot
    assert astar.heuristic_snapshot["END"] == 0.0
