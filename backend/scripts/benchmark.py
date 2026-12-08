"""Reproducible benchmark comparing BFS, DFS, UCS, and A* on normal & breakdown scenarios."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.engine.algorithms import astar_route, compare_all_algorithms
from app.engine.graph import FactoryGraph


def print_table(title: str, results) -> None:
    print(f"\n=== {title} ===")
    print(f"{'Algo':<6} | {'Time(h)':<8} | {'Cost($)':<9} | {'Nodes':<6} | {'Run(ms)':<9} | Path")
    print("-" * 92)
    for r in results:
        path_str = " -> ".join(r.path) if r.found else "NOT FOUND"
        print(
            f"{r.algorithm:<6} | {r.total_time_hrs:<8.2f} | {r.total_cost_usd:<9.2f} | "
            f"{r.nodes_expanded:<6} | {r.execution_time_ms:<9.4f} | {path_str}"
        )


def main() -> None:
    healthy = FactoryGraph(quantity_meters=5000.0, mode="balanced")
    healthy_results = compare_all_algorithms(healthy)
    print_table("Scenario 1: 5,000m Cotton Order (All Machines Operational)", healthy_results)

    broken = FactoryGraph.with_down_machines({"W2"}, quantity_meters=5000.0, mode="balanced")
    recovery_results = compare_all_algorithms(broken)
    print_table("Scenario 2: Mid-Order Breakdown (Loom W2 DOWN)", recovery_results)

    baseline = next(r for r in healthy_results if r.algorithm == "A*")
    recovered = astar_route(broken)
    print("\n=== Recovery Summary ===")
    print(f"Baseline A* Path : {' -> '.join(baseline.path)}")
    print(f"Recovered A* Path: {' -> '.join(recovered.path)}")
    print(f"Time Delta       : {recovered.total_time_hrs - baseline.total_time_hrs:+.2f} hrs")
    print(f"Cost Delta       : {recovered.total_cost_usd - baseline.total_cost_usd:+.2f} USD")
    print(f"Recovery Latency : {recovered.execution_time_ms:.4f} ms (vs ~4.5 hrs manual reroute)")


if __name__ == "__main__":
    main()
