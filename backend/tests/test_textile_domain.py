from fastapi.testclient import TestClient

from app.engine.algorithms import astar_route
from app.engine.graph import FactoryGraph
from app.main import app


def test_fabric_compatibility_constraints():
    # Polyester cannot use Sanforizing F2, Open-End S2, or Vat Dyeing D3
    poly_graph = FactoryGraph(quantity_meters=4000.0, fabric_type="Polyester Blend")
    assert not poly_graph.is_node_available("F2")
    assert not poly_graph.is_node_available("S2")
    assert not poly_graph.is_node_available("D3")
    poly_res = astar_route(poly_graph)
    assert poly_res.found is True
    assert "F2" not in poly_res.path
    assert "D3" not in poly_res.path

    # Indigo Denim cannot use Air-Jet W1
    denim_graph = FactoryGraph(quantity_meters=5000.0, fabric_type="Indigo Denim")
    assert not denim_graph.is_node_available("W1")
    denim_res = astar_route(denim_graph)
    assert denim_res.found is True
    assert "W1" not in denim_res.path


def test_batch_capacity_and_peak_tariff_economics():
    off_peak = FactoryGraph(quantity_meters=9000.0, fabric_type="Cotton", peak_tariff=False)
    peak = FactoryGraph(quantity_meters=9000.0, fabric_type="Cotton", peak_tariff=True)
    res_off = astar_route(off_peak)
    res_peak = astar_route(peak)
    assert res_off.found and res_peak.found
    assert res_off.batch_setups >= 1  # Exceeds dyeing vat batch capacity (8000m)
    assert res_off.total_energy_kwh > 0
    assert res_peak.total_cost_usd > res_off.total_cost_usd


def test_work_order_lifecycle_api():
    with TestClient(app) as client:
        client.post("/api/factory/reset")
        orders = client.get("/api/orders")
        assert orders.status_code == 200
        assert len(orders.json()) >= 3

        created = client.post(
            "/api/orders",
            json={
                "client_name": "Gul Ahmed Export",
                "fabric_type": "Polyester Blend",
                "fabric_gsm": 165,
                "color_shade": "Midnight Navy",
                "quantity_meters": 4500,
                "deadline_hours": 40,
                "mode": "balanced",
                "peak_tariff": False,
            },
        )
        assert created.status_code == 200
        order_id = created.json()["id"]
        assert created.json()["fabric_gsm"] == 165
        assert created.json()["color_shade"] == "Midnight Navy"
        assert created.json()["dye_lot_code"].startswith("LOT-")
        assert "F2" not in created.json()["assigned_path"]

        factory_resp = client.get("/api/factory")
        assert factory_resp.status_code == 200
        machines_by_id = {m["id"]: m for m in factory_resp.json()["machines"]}
        assert machines_by_id["W2"]["floor_zone"] == "Weaving Shed B"
        assert machines_by_id["W2"]["maintenance_hours_left"] == 6.5
        assert isinstance(machines_by_id["S1"]["active_order_codes"], list)

        adv = client.post(f"/api/orders/{order_id}/advance")
        assert adv.status_code == 200
        assert adv.json()["current_step_index"] == 1
        assert adv.json()["status"] == "in_progress"

        rec = client.post(
            f"/api/orders/{order_id}/recover",
            json={"failed_machine_id": "W2"},
        )
        assert rec.status_code == 200
        assert rec.json()["order"]["status"] == "recovered"
        assert "W2" not in rec.json()["order"]["assigned_path"]

        from app.db.models import WorkOrder
        from app.db.session import SessionLocal

        with SessionLocal() as db:
            row = db.get(WorkOrder, order_id)
            if row is not None:
                db.delete(row)
                db.commit()

        client.post("/api/factory/reset")
