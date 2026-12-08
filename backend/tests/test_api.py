from fastapi.testclient import TestClient

from app.main import app


def test_full_routing_and_recovery_api_flow():
    with TestClient(app) as client:
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        reset = client.post("/api/factory/reset")
        assert reset.status_code == 200
        assert reset.json()["down_count"] == 0

        compare = client.post(
            "/api/routes/compare",
            json={"fabric_type": "Cotton", "quantity_meters": 5000, "deadline_hours": 72, "mode": "balanced"},
        )
        assert compare.status_code == 200
        comp_data = compare.json()
        assert len(comp_data["results"]) == 4
        assert "W2" in comp_data["recommended_path"]

        recover = client.post(
            "/api/routes/recover",
            json={
                "failed_machine_id": "W2",
                "quantity_meters": 5000,
                "deadline_hours": 72,
                "mode": "balanced",
                "previous_path": comp_data["recommended_path"],
            },
        )
        assert recover.status_code == 200
        rec_data = recover.json()
        assert rec_data["recovered_result"]["found"] is True
        assert rec_data["completed_prefix"] == ["START", "S1"]
        assert rec_data["resumed_from_node"] == "S1"
        assert rec_data["recovered_result"]["path"][:2] == ["START", "S1"]
        assert "W2" not in rec_data["recovered_result"]["path"]
        assert "W4" in rec_data["recovered_result"]["path"]

        # Test live queue tuning and curated scenarios
        scenarios = client.get("/api/scenarios")
        assert scenarios.status_code == 200
        assert len(scenarios.json()) == 4

        congestion = client.post("/api/scenarios/peak-congestion/apply")
        assert congestion.status_code == 200
        cong_path = congestion.json()["comparison"]["recommended_path"]
        assert "S2" in cong_path  # Diverted away from congested S1 & W2

        queue_patch = client.patch("/api/machines/W4", json={"queue_wait_hrs": 0.2})
        assert queue_patch.status_code == 200
        assert queue_patch.json()["queue_wait_hrs"] == 0.2

        history = client.get("/api/history?limit=5")
        assert history.status_code == 200
        assert len(history.json()) >= 2

        # Clean up factory state back to operational
        client.post("/api/factory/reset")
