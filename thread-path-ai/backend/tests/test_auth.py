import uuid

from fastapi.testclient import TestClient

from app.main import app


def test_register_login_demo_and_me():
    unique_email = f"operator-{uuid.uuid4().hex[:8]}@threadpath.ai"
    with TestClient(app) as client:
        # Demo login works out of the box
        demo = client.post("/api/auth/demo")
        assert demo.status_code == 200
        demo_token = demo.json()["access_token"]
        me_demo = client.get("/api/auth/me", headers={"Authorization": f"Bearer {demo_token}"})
        assert me_demo.status_code == 200
        assert me_demo.json()["email"] == "supervisor@threadpath.ai"

        # Register new operator
        reg = client.post(
            "/api/auth/register",
            json={
                "full_name": "Aseem Raheem",
                "email": unique_email,
                "password": "Password@123",
                "role": "operator",
            },
        )
        assert reg.status_code == 200
        reg_token = reg.json()["access_token"]

        # Login with registered credentials
        login = client.post(
            "/api/auth/login",
            json={"email": unique_email, "password": "Password@123"},
        )
        assert login.status_code == 200
        assert login.json()["user"]["email"] == unique_email

        # Reject invalid token
        bad = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.token.here"})
        assert bad.status_code == 401
        ok = client.get("/api/auth/me", headers={"Authorization": f"Bearer {reg_token}"})
        assert ok.status_code == 200
