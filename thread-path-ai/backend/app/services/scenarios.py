from __future__ import annotations

from sqlalchemy.orm import Session

from app.db.models import Machine
from app.db.seed import reset_factory
from app.services.factory_cache import invalidate as invalidate_factory_cache
from app.schemas.api import ScenarioApplyOut, ScenarioOut
from app.services.routing_service import compare_and_persist, get_factory_snapshot

CURATED_SCENARIOS: list[ScenarioOut] = [
    ScenarioOut(
        id="urgent-cotton-w2",
        title="Urgent Export Cotton",
        subtitle="5,000m · 42h tight ship cutoff · Balanced routing",
        fabric_type="Export Cotton",
        quantity_meters=5000.0,
        deadline_hours=42.0,
        mode="balanced",
        prompt="Route 5,000m export cotton fabric due in 42 hours with balanced cost and time.",
        down_machines=[],
        queue_overrides={},
    ),
    ScenarioOut(
        id="eco-linen-cost",
        title="Eco-Batch Linen",
        subtitle="8,000m · Lowest cost · Vat D3 excluded",
        fabric_type="Organic Linen",
        quantity_meters=8000.0,
        deadline_hours=96.0,
        mode="cheapest",
        prompt="Find the lowest operating cost route for 8,000m organic linen due in 96 hours.",
        down_machines=[],
        queue_overrides={},
    ),
    ScenarioOut(
        id="cascading-outage",
        title="Cascading Line Outage",
        subtitle="5,000m · Loom W2 & Vat D3 offline simultaneously",
        fabric_type="Export Cotton",
        quantity_meters=5000.0,
        deadline_hours=60.0,
        mode="balanced",
        prompt="Loom W2 and Dyeing D3 are both down. Plan the optimal remaining route for 5,000m cotton.",
        down_machines=["W2", "D3"],
        queue_overrides={},
    ),
    ScenarioOut(
        id="peak-congestion",
        title="Peak Shift Congestion",
        subtitle="5,000m Indigo Denim · High queues on S1 & W2",
        fabric_type="Indigo Denim",
        quantity_meters=5000.0,
        deadline_hours=48.0,
        mode="fastest",
        prompt="Spinning S1 and Loom W2 have heavy shift queues. Route 5,000m denim as fast as possible.",
        down_machines=[],
        queue_overrides={"S1": 6.5, "W2": 7.0},
    ),
]


def list_scenarios() -> list[ScenarioOut]:
    return CURATED_SCENARIOS


def apply_scenario(db: Session, scenario_id: str) -> ScenarioApplyOut:
    scenario = next((s for s in CURATED_SCENARIOS if s.id == scenario_id), None)
    if scenario is None:
        raise KeyError(f"Unknown scenario_id: {scenario_id}")

    reset_factory(db)
    # One transaction for every change (each separate commit would cost a slow network round trip).
    for machine_id in scenario.down_machines:
        machine = db.get(Machine, machine_id)
        if machine is not None:
            machine.status = "down"
    for machine_id, queue_hrs in scenario.queue_overrides.items():
        machine = db.get(Machine, machine_id)
        if machine is not None:
            machine.queue_wait_hrs = max(0.0, float(queue_hrs))
    db.commit()
    invalidate_factory_cache()

    factory = get_factory_snapshot(db)
    comparison = compare_and_persist(
        db,
        fabric_type=scenario.fabric_type,
        quantity_meters=scenario.quantity_meters,
        deadline_hours=scenario.deadline_hours,
        mode=scenario.mode,
        natural_prompt=scenario.prompt,
        persist=False,  # trying a situation is a what-if, not a real order
    )
    return ScenarioApplyOut(scenario=scenario, factory=factory, comparison=comparison)
