# Rule 03: OpenAI Agents SDK Integration (Multi-Provider: Gemini, Free & OpenAI)

The AI Agent layer in `backend/app/agents/` MUST use the official **OpenAI Agents SDK** (`openai-agents`).

## Supported Model Backends
- **Google Gemini (Free Tier via Google AI Studio)**: `GEMINI_API_KEY` + `base_url="https://generativelanguage.googleapis.com/v1beta/openai/"` wrapped in `OpenAIChatCompletionsModel(model=..., openai_client=AsyncOpenAI(...))`.
- **Groq / OpenRouter / Custom OpenAI-Compatible (Free/Local)**: `GROQ_API_KEY` / `OPENROUTER_API_KEY` / `LLM_BASE_URL` wrapped in `OpenAIChatCompletionsModel`.
- **OpenAI Native**: `OPENAI_API_KEY`.
- **Mandatory SDK Rule for Non-OpenAI Keys**: Always call `set_tracing_disabled(True)` when running non-OpenAI endpoints so the SDK does not attempt to export traces using a missing OpenAI key, and use `OpenAIChatCompletionsModel` (not the default Responses API).

## Agent Architecture (3 Focused Agents)
1. **Planner Agent**: Parses plain-language orders and calls `inspect_factory_status` + `compare_routing_algorithms`.
2. **Recovery Agent**: Handles breakdown alerts and calls `trigger_breakdown_recovery`.
3. **Explainer Agent**: Turns tool results into a concise supervisor report citing only real tool numbers.

## Guardrails
- Agents MUST NEVER invent machine IDs, costs, or times.
- `@function_tool` parameters must stay flat primitives (`str`, `float`, `int`) for broad compatibility with Gemini & open models.
- Provide deterministic fallback when no LLM API key is configured so local tests and offline demos never crash.
