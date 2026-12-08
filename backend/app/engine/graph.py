from __future__ import annotations

import math
from dataclasses import replace

from app.engine.dataset import DEFAULT_MACHINES, DEFAULT_TRANSFERS
from app.engine.models import MachineNode, OptimizationMode, TransferEdge

TIME_PENALTY_USD_PER_HR = 25.0


def normalize_fabric_key(fabric_type: str) -> str:
    """Map free-text textile fabric labels to canonical compatibility keys."""
    lower = fabric_type.strip().lower()
    if "denim" in lower:
        return "denim"
    if "poly" in lower or "synthetic" in lower:
        return "polyester"
    if "linen" in lower or "organic" in lower:
        return "linen"
    return "cotton"


class FactoryGraph:
    """Weighted directed graph representing the textile production floor."""

    def __init__(
        self,
        machines: list[MachineNode] | None = None,
        transfers: list[TransferEdge] | None = None,
        quantity_meters: float = 5000.0,
        mode: OptimizationMode = "balanced",
        fabric_type: str = "Cotton",
        peak_tariff: bool = False,
    ) -> None:
        if quantity_meters <= 0:
            raise ValueError("quantity_meters must be positive")

        source_machines = machines if machines is not None else DEFAULT_MACHINES
        source_transfers = transfers if transfers is not None else DEFAULT_TRANSFERS

        self.quantity_meters = float(quantity_meters)
        self.scale = self.quantity_meters / 1000.0
        self.mode: OptimizationMode = mode
        self.fabric_key = normalize_fabric_key(fabric_type)
        self.peak_tariff = peak_tariff

        self.nodes: dict[str, MachineNode] = {m.id: m for m in source_machines}
        self.adjacency: dict[str, list[TransferEdge]] = {m_id: [] for m_id in self.nodes}
        for edge in source_transfers:
            if edge.from_id in self.adjacency and edge.to_id in self.nodes:
                self.adjacency[edge.from_id].append(edge)

    @classmethod
    def with_down_machines(
        cls,
        down_ids: set[str],
        quantity_meters: float = 5000.0,
        mode: OptimizationMode = "balanced",
        fabric_type: str = "Cotton",
        peak_tariff: bool = False,
    ) -> FactoryGraph:
        """Create a graph copy from default dataset with specific machines marked down."""
        updated = [
            replace(m, status="down") if m.id in down_ids else m
            for m in DEFAULT_MACHINES
        ]
        return cls(
            machines=updated,
            transfers=DEFAULT_TRANSFERS,
            quantity_meters=quantity_meters,
            mode=mode,
            fabric_type=fabric_type,
            peak_tariff=peak_tariff,
        )

    def is_node_available(self, node_id: str) -> bool:
        node = self.nodes.get(node_id)
        return (
            node is not None
            and node.is_operational
            and node.supports_fabric(self.fabric_key)
        )

    def _batch_setup_for_node(self, node: MachineNode) -> tuple[int, float, float]:
        """Return (extra_batches, setup_time_hrs, setup_cost_usd) if order exceeds batch capacity."""
        if node.stage.startswith("virtual") or self.quantity_meters <= node.max_batch_meters:
            return 0, 0.0, 0.0
        total_batches = math.ceil(self.quantity_meters / node.max_batch_meters)
        extra_setups = max(0, total_batches - 1)
        return extra_setups, extra_setups * 0.8, extra_setups * 35.0

    def step_details(self, edge: TransferEdge) -> tuple[float, float, float, float, int]:
        """Return (step_time_hrs, step_cost_usd, composite_weight, step_energy_kwh, extra_setups)."""
        target = self.nodes[edge.to_id]
        extra_setups, setup_hrs, setup_cost = self._batch_setup_for_node(target)
        step_time = (
            edge.transfer_time_hrs
            + target.queue_wait_hrs
            + setup_hrs
            + (target.base_time_per_1k * self.scale)
        )
        energy_kwh = target.energy_kwh_per_1k * self.scale
        tariff_surcharge = (energy_kwh * 0.04) if self.peak_tariff else 0.0
        step_cost = (
            edge.transfer_cost_usd
            + setup_cost
            + tariff_surcharge
            + (target.cost_per_1k * self.scale)
        )

        if self.mode == "fastest":
            weight = step_time
        elif self.mode == "cheapest":
            weight = step_cost
        else:
            weight = step_cost + TIME_PENALTY_USD_PER_HR * step_time

        return step_time, step_cost, weight, energy_kwh, extra_setups

    def step_metrics(self, edge: TransferEdge) -> tuple[float, float, float]:
        """Compute (step_time_hrs, step_cost_usd, composite_weight) for traversing edge."""
        dt, dc, dw, _, _ = self.step_details(edge)
        return dt, dc, dw

    def neighbors(self, node_id: str) -> list[TransferEdge]:
        """Return outgoing edges whose destination machine is operational & fabric-compatible."""
        if not self.is_node_available(node_id):
            return []
        return [
            edge
            for edge in self.adjacency.get(node_id, [])
            if self.is_node_available(edge.to_id)
        ]

    def evaluate_path_details(self, path: list[str]) -> tuple[float, float, float, float, int]:
        """Calculate (total_time_hrs, total_cost_usd, total_weight, total_energy_kwh, batch_setups)."""
        total_time = 0.0
        total_cost = 0.0
        total_weight = 0.0
        total_energy = 0.0
        total_setups = 0
        for u, v in zip(path, path[1:]):
            edge = next((e for e in self.adjacency.get(u, []) if e.to_id == v), None)
            if edge is None:
                raise ValueError(f"Invalid edge in path: {u} -> {v}")
            dt, dc, dw, de, ds = self.step_details(edge)
            total_time += dt
            total_cost += dc
            total_weight += dw
            total_energy += de
            total_setups += ds
        return (
            round(total_time, 2),
            round(total_cost, 2),
            round(total_weight, 2),
            round(total_energy, 1),
            total_setups,
        )

    def evaluate_path(self, path: list[str]) -> tuple[float, float, float]:
        """Calculate exact (total_time_hrs, total_cost_usd, total_weight) for a path."""
        t, c, w, _, _ = self.evaluate_path_details(path)
        return t, c, w
