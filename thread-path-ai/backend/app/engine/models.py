from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal

OptimizationMode = Literal["balanced", "fastest", "cheapest"]
MachineStatus = Literal["operational", "down", "maintenance"]
AlgorithmName = Literal["BFS", "DFS", "UCS", "A*"]


@dataclass(frozen=True)
class MachineNode:
    """Represents a factory machine or virtual terminal node."""

    id: str
    name: str
    stage: str
    status: MachineStatus = "operational"
    base_time_per_1k: float = 0.0
    queue_wait_hrs: float = 0.0
    cost_per_1k: float = 0.0
    pos_x: int = 0
    pos_y: int = 0
    supported_fabrics: tuple[str, ...] = ("all",)
    energy_kwh_per_1k: float = 0.0
    max_batch_meters: float = 20000.0
    floor_zone: str = "Main Floor"
    gsm_range: str = "100–450 GSM"
    maintenance_hours_left: float = 48.0

    @property
    def is_operational(self) -> bool:
        return self.status == "operational"

    def supports_fabric(self, fabric_key: str) -> bool:
        return "all" in self.supported_fabrics or fabric_key in self.supported_fabrics


@dataclass(frozen=True)
class TransferEdge:
    """Directed material transfer between two machine nodes."""

    from_id: str
    to_id: str
    transfer_time_hrs: float
    transfer_cost_usd: float


@dataclass
class SearchResult:
    """Unified result contract returned by BFS, DFS, UCS, and A*."""

    algorithm: AlgorithmName
    found: bool
    path: list[str] = field(default_factory=list)
    total_time_hrs: float = 0.0
    total_cost_usd: float = 0.0
    total_weight: float = 0.0
    total_energy_kwh: float = 0.0
    batch_setups: int = 0
    hops: int = 0
    nodes_expanded: int = 0
    expansion_order: list[str] = field(default_factory=list)
    heuristic_snapshot: dict[str, float] = field(default_factory=dict)
    execution_time_ms: float = 0.0
    all_paths_count: int | None = None
    optimal_for: str = ""
    notes: str = ""
