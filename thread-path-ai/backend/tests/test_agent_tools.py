from agents import OpenAIChatCompletionsModel
from fastapi.testclient import TestClient

from app.agents import workflow as wf
from app.agents.workflow import _build_agents, resolve_agent_model
from app.config import Settings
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

        client.post("/api/factory/reset")
