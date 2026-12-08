import pytest

from app.engine.graph import FactoryGraph


def test_graph_builds_all_nodes_and_edges():
    graph = FactoryGraph(quantity_meters=5000.0, mode="balanced")
    assert len(graph.nodes) == 16  # 14 physical/integrated machines + START + END
    assert graph.is_node_available("W2")
    assert len(graph.neighbors("START")) == 2


def test_down_machine_excluded_from_neighbors():
    graph = FactoryGraph.with_down_machines({"W2"}, quantity_meters=5000.0)
    assert not graph.is_node_available("W2")
    s1_targets = {edge.to_id for edge in graph.neighbors("S1")}
    assert "W2" not in s1_targets
    assert {"W1", "W3", "W4"}.issubset(s1_targets)


def test_weight_scales_with_quantity():
    g_small = FactoryGraph(quantity_meters=1000.0, mode="cheapest")
    g_large = FactoryGraph(quantity_meters=5000.0, mode="cheapest")
    path = ["START", "S1", "W2", "D2", "F1", "P1", "END"]
    _, cost_small, _ = g_small.evaluate_path(path)
    _, cost_large, _ = g_large.evaluate_path(path)
    assert cost_large > cost_small


def test_invalid_quantity_raises():
    with pytest.raises(ValueError):
        FactoryGraph(quantity_meters=0)
