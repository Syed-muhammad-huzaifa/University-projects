---
name: openai-agents-routing
description: >-
  Use this skill when building or updating the OpenAI Agents SDK layer (Planner Agent,
  Recovery Agent, Explainer Agent) with Google Gemini, Groq, OpenRouter, or OpenAI models
  in ThreadPath AI.
---

# OpenAI Agents Routing Skill (Gemini & Free Model Compatible)

## Purpose
Connect the pure-Python factory search engine and Neon DB state to natural-language supervisor workflows using the OpenAI Agents SDK (`openai-agents`), supporting **Google Gemini** and **free OpenAI-compatible endpoints** via `OpenAIChatCompletionsModel`.

## Procedure
1. **Provider Resolution (`backend/app/agents/workflow.py`)**:
   - Inspect `Settings` (`LLM_PROVIDER`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `OPENAI_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`).
   - For Gemini (`https://generativelanguage.googleapis.com/v1beta/openai/`), Groq (`https://api.groq.com/openai/v1`), OpenRouter (`https://openrouter.ai/api/v1`), or custom OpenAI-compatible endpoints:
     - Create `AsyncOpenAI(api_key=..., base_url=...)`.
     - Wrap with `OpenAIChatCompletionsModel(model=model_name, openai_client=client)` (because third-party endpoints implement Chat Completions, not OpenAI's Responses API).
     - Call `set_tracing_disabled(True)` to prevent OpenAI tracing export errors when no OpenAI key is set.
   - If no API key is configured, fall back cleanly to deterministic brief generation (`agent_mode="deterministic-fallback"`).
2. **Keep Tool Schemas Provider-Safe (`backend/app/agents/tools.py`)**:
   - Use flat primitive arguments (`float`, `str`) on `@function_tool` functions so Gemini/Llama tool-calling emits valid JSON arguments reliably.
3. **Verify**:
   - Unit-test provider resolution for Gemini, Groq, OpenRouter, OpenAI, and fallback mode without making paid network calls (`pytest backend/tests/test_agent_tools.py -v`).
