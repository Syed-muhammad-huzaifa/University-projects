from agents import OpenAIChatCompletionsModel
from fastapi.testclient import TestClient

from app.agents import workflow as wf
from app.agents.workflow import _build_agents, resolve_agent_model
from app.config import Settings, mask_secret, update_runtime_ai_config
from app.main import app


def test_gemini_and_free_provider_resolution():
    # Fallback when no keys configured (ignore local .env during unit test)
    m_none, label_none = resolve_agent_model(Settings(_env_file=None))
    assert m_none is None
    assert label_none == "deterministic"

    # Google Gemini via OpenAI-compatible ChatCompletions endpoint
    m_gem, label_gem = resolve_agent_model(Settings(_env_file=None, gemini_api_key="AIza-test-key"))
    assert isinstance(m_gem, OpenAIChatCompletionsModel)
    assert label_gem == "gemini:gemini-2.5-flash"

    # Groq free model
    m_groq, label_groq = resolve_agent_model(Settings(_env_file=None, groq_api_key="gsk-test-key"))
    assert isinstance(m_groq, OpenAIChatCompletionsModel)
    assert label_groq == "groq:openai/gpt-oss-120b"

    # OpenRouter free model
    m_or, label_or = resolve_agent_model(Settings(_env_file=None, openrouter_api_key="sk-or-test-key"))
    assert isinstance(m_or, OpenAIChatCompletionsModel)
    assert label_or == "openrouter:meta-llama/llama-3.3-70b-instruct:free"


def test_openai_agents_sdk_definitions_and_fallback_endpoints(monkeypatch):
    planner, recovery, explainer = _build_agents("gpt-4o-mini")
    assert planner.name == "Planner Agent"
    assert recovery.name == "Recovery Agent"
    assert explainer.name == "Explainer Agent"
    assert len(planner.tools) == 2
    assert len(recovery.tools) == 2

    # Force deterministic fallback in unit tests even when .env has live keys
    monkeypatch.setattr(wf, "resolve_agent_model", lambda settings=None: (None, "deterministic"))

    with TestClient(app) as client:
        client.post("/api/factory/reset")
        plan = client.post(
            "/api/agents/plan",
            json={
                "prompt": "Route 5,000m cotton fabric due in 72 hours",
                "quantity_meters": 5000,
                "deadline_hours": 72,
                "mode": "balanced",
            },
        )
        assert plan.status_code == 200
        plan_json = plan.json()
        assert "W2" in plan_json["chosen_path"]
        assert plan_json["model_used"] == "deterministic"
        assert len(plan_json["comparison_results"]) == 4
        assert "Chosen Optimal Route" in plan_json["supervisor_brief"]

        rec = client.post(
            "/api/agents/recover",
            json={
                "prompt": "Loom W2 broke down mid-order, recover immediately",
                "failed_machine_id": "W2",
                "quantity_meters": 5000,
                "deadline_hours": 72,
                "mode": "balanced",
            },
        )
        assert rec.status_code == 200
        rec_json = rec.json()
        assert "W2" not in rec_json["chosen_path"]
        assert "W4" in rec_json["chosen_path"]
        assert "Breakdown Alert" in rec_json["supervisor_brief"]

        status = client.get("/api/agents/status")
        assert status.status_code == 200
        assert "active_model" in status.json()

        diag = client.get("/api/agents/diagnostics")
        assert diag.status_code == 200
        diag_json = diag.json()
        assert diag_json["risk_score"] >= 0
        assert len(diag_json["alerts"]) >= 1
        assert diag_json["preemptive_bypass_machine"] == "W2"

        ask = client.post(
            "/api/agents/ask",
            json={
                "question": "Which loom has preventive maintenance risk right now?",
                "fabric_type": "Export Cotton",
                "quantity_meters": 5000,
                "deadline_hours": 42,
                "mode": "balanced",
            },
        )
        assert ask.status_code == 200
        ask_json = ask.json()
        assert "Supervisor Copilot Assessment" in ask_json["answer"]
        assert "scan_plant_bottlenecks" in ask_json["tool_calls_used"]
        assert len(ask_json["suggested_actions"]) >= 1

        hi_res = client.post(
            "/api/agents/ask",
            json={
                "question": "hi",
                "fabric_type": "Export Cotton",
                "quantity_meters": 5000,
                "deadline_hours": 42,
                "mode": "balanced",
            },
        )
        assert hi_res.status_code == 200
        hi_json = hi_res.json()
        assert hi_json["intent"] == "greeting"
        assert "Hello" in hi_json["answer"]

        sim_res = client.post(
            "/api/agents/ask",
            json={
                "question": "What happens if W2 goes down right now?",
                "fabric_type": "Export Cotton",
                "quantity_meters": 5000,
                "deadline_hours": 42,
                "mode": "balanced",
                "history": [{"role": "user", "content": "hi"}],
            },
        )
        assert sim_res.status_code == 200
        sim_json = sim_res.json()
        assert sim_json["intent"] == "breakdown_sim"
        assert "W4" in sim_json["suggested_path"]

        client.post("/api/factory/reset")


def test_runtime_gemini_config_and_admin_endpoints(tmp_path, monkeypatch):
    assert mask_secret("") == ""
    assert mask_secret("short") == "•••••"
    assert mask_secret("AIzaSyDummyKey123456") == "AIza••••3456"

    temp_env = tmp_path / ".env"
    temp_env.write_text(
        "DATABASE_URL=postgresql://user:pass@localhost:5432/neondb\nGEMINI_API_KEY=\n",
        encoding="utf-8",
    )

    try:
        Settings(_env_file=None, database_url="sqlite:///./bad.db").normalized_database_url
        raise AssertionError("Expected SQLite database_url to be rejected")
    except RuntimeError:
        pass

    # Save & restore real Settings fields around test
    from app.config import get_settings

    cfg = get_settings()
    orig_key = cfg.gemini_api_key
    orig_model = cfg.gemini_model
    orig_provider = cfg.llm_provider

    try:
        updated = update_runtime_ai_config(
            gemini_api_key="AIzaTestSecret9988",
            gemini_model="gemini-2.5-pro",
            env_path=temp_env,
        )
        assert updated.gemini_api_key == "AIzaTestSecret9988"
        assert updated.gemini_model == "gemini-2.5-pro"
        assert "GEMINI_API_KEY=AIzaTestSecret9988" in temp_env.read_text(encoding="utf-8")

        cleared = update_runtime_ai_config(clear_key=True, env_path=temp_env)
        assert cleared.gemini_api_key == ""

        # Admin endpoint auth + mocked live probe check
        import app.api.agents as agents_api

        monkeypatch.setattr(agents_api, "update_runtime_ai_config", lambda **kw: update_runtime_ai_config(**{**kw, "env_path": temp_env}))

        async def _fake_probe_ok(api_key: str, model_name: str):
            return True, 112.5, f"Verified live connection to {model_name}."

        monkeypatch.setattr(agents_api, "probe_gemini_connection", _fake_probe_ok)

        with TestClient(app) as client:
            unauth = client.get("/api/agents/config")
            assert unauth.status_code == 401

            demo = client.post("/api/auth/demo").json()
            headers = {"Authorization": f"Bearer {demo['access_token']}"}

            save = client.post(
                "/api/agents/config",
                headers=headers,
                json={
                    "gemini_api_key": "AIzaLiveMockKey7766",
                    "gemini_model": "gemini-2.5-flash",
                    "verify_connection": True,
                },
            )
            assert save.status_code == 200
            save_json = save.json()
            assert save_json["verified"] is True
            assert save_json["gemini_configured"] is True
            assert save_json["masked_key"] == "AIza••••7766"
            assert save_json["latency_ms"] == 112.5

            clear_req = client.post(
                "/api/agents/config",
                headers=headers,
                json={"clear_key": True, "gemini_model": "gemini-2.5-flash"},
            )
            assert clear_req.status_code == 200
            assert clear_req.json()["gemini_configured"] is False
    finally:
        cfg.gemini_api_key = orig_key
        cfg.gemini_model = orig_model
        cfg.llm_provider = orig_provider
