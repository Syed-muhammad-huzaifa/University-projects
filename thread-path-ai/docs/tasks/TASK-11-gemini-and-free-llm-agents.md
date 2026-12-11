# TASK-11: OpenAI Agents SDK Multi-Provider Support (Gemini & Free Models)

- **Phase:** Phase 6 — Free/Gemini LLM Integration
- **Skill:** `.agents/skills/openai-agents-routing/SKILL.md`
- **Goal:** Configure `openai-agents` to run natively with **Google Gemini** (`GEMINI_API_KEY`), **Groq**, **OpenRouter**, or **OpenAI** using `OpenAIChatCompletionsModel` + `AsyncOpenAI` + `set_tracing_disabled(True)`.

## Deliverables
1. Updated `backend/.env.example` & `backend/app/config.py` with `LLM_PROVIDER`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL`.
2. Updated `backend/app/agents/workflow.py` (`resolve_agent_model()` returning `(model_or_str, provider_label)`).
3. `model_used` field in `AgentWorkflowOut` (`backend/app/schemas/api.py`) and displayed in `frontend/src/components/AgentBriefPanel.tsx`.
4. Unit tests in `backend/tests/test_agent_tools.py` verifying Gemini/Groq/OpenRouter `OpenAIChatCompletionsModel` wiring and fallback.

## Verification
- `pytest -v` passes all unit tests including Gemini provider resolution checks.
- `npm run build` passes cleanly in `frontend/`.
