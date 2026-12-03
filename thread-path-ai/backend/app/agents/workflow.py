from __future__ import annotations

import os
from typing import Any

from agents import (
    Agent,
    AsyncOpenAI,
    OpenAIChatCompletionsModel,
    Runner,
    set_tracing_disabled,
)
from sqlalchemy.orm import Session

from app.agents.tools import (
    AgentContext,
    compare_routing_algorithms,
    inspect_factory_status,
    trigger_breakdown_recovery,
)
from app.config import Settings, get_settings
from app.db.models import RouteRun
from app.engine.models import OptimizationMode
from app.schemas.api import AgentWorkflowOut, SearchResultOut
from app.services.routing_service import compare_and_persist, recover_and_persist

GEMINI_OPENAI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/"
GROQ_OPENAI_BASE_URL = "https://api.groq.com/openai/v1"
OPENROUTER_OPENAI_BASE_URL = "https://openrouter.ai/api/v1"


def _is_real_key(key: str) -> bool:
    clean = key.strip()
    return bool(clean) and not clean.startswith("sk-your-") and not clean.startswith("your-")


def resolve_agent_model(settings: Settings | None = None) -> tuple[Any | None, str]:
    """
    Resolve the LLM model for OpenAI Agents SDK across Gemini, Groq, OpenRouter,
    custom OpenAI-compatible endpoints, or OpenAI.

    Returns (model_object_or_name, display_label). Returns (None, "deterministic")
    when no usable API key is configured.
    """
    cfg = settings or get_settings()
    provider = cfg.llm_provider.strip().lower()

    if provider == "auto":
        if _is_real_key(cfg.gemini_api_key):
            provider = "gemini"
        elif _is_real_key(cfg.groq_api_key):
            provider = "groq"
        elif _is_real_key(cfg.openrouter_api_key):
            provider = "openrouter"
        elif cfg.llm_base_url.strip() and _is_real_key(cfg.llm_api_key or "local"):
            provider = "custom"
        elif _is_real_key(cfg.openai_api_key):
            provider = "openai"
        else:
            return None, "deterministic"

    if provider == "gemini" and _is_real_key(cfg.gemini_api_key):
        set_tracing_disabled(True)
        model_name = cfg.llm_model.strip() or cfg.gemini_model
        client = AsyncOpenAI(
            api_key=cfg.gemini_api_key.strip(),
            base_url=GEMINI_OPENAI_BASE_URL,
        )
        return OpenAIChatCompletionsModel(model=model_name, openai_client=client), f"gemini:{model_name}"

    if provider == "groq" and _is_real_key(cfg.groq_api_key):
        set_tracing_disabled(True)
        model_name = cfg.llm_model.strip() or cfg.groq_model
        client = AsyncOpenAI(
            api_key=cfg.groq_api_key.strip(),
            base_url=GROQ_OPENAI_BASE_URL,
        )
        return OpenAIChatCompletionsModel(model=model_name, openai_client=client), f"groq:{model_name}"

    if provider == "openrouter" and _is_real_key(cfg.openrouter_api_key):
        set_tracing_disabled(True)
        model_name = cfg.llm_model.strip() or cfg.openrouter_model
        client = AsyncOpenAI(
            api_key=cfg.openrouter_api_key.strip(),
            base_url=OPENROUTER_OPENAI_BASE_URL,
        )
        return OpenAIChatCompletionsModel(model=model_name, openai_client=client), f"openrouter:{model_name}"

    if provider == "custom" and cfg.llm_base_url.strip():
        set_tracing_disabled(True)
        model_name = cfg.llm_model.strip() or "llama3.1"
        client = AsyncOpenAI(
            api_key=(cfg.llm_api_key.strip() or "local"),
            base_url=cfg.llm_base_url.strip(),
        )
        return OpenAIChatCompletionsModel(model=model_name, openai_client=client), f"custom:{model_name}"

    if provider == "openai" and _is_real_key(cfg.openai_api_key):
        os.environ["OPENAI_API_KEY"] = cfg.openai_api_key.strip()
        set_tracing_disabled(False)
        model_name = cfg.llm_model.strip() or cfg.openai_model
        return model_name, f"openai:{model_name}"

    return None, "deterministic"


def _build_agents(model: Any) -> tuple[Agent[AgentContext], Agent[AgentContext], Agent[AgentContext]]:
    planner_agent = Agent[AgentContext](
        name="Planner Agent",
        model=model,
        instructions=(
            "You are the ThreadPath AI Production Planner Agent for a textile factory. "
            "Always call `inspect_factory_status` and `compare_routing_algorithms` using the order's "
            "quantity_meters, deadline_hours, and mode. Never invent machine IDs, times, or costs. "
            "Return a concise JSON-free summary of the optimal A* route and how BFS/DFS/UCS compared."
        ),
        tools=[inspect_factory_status, compare_routing_algorithms],
    )

    recovery_agent = Agent[AgentContext](
        name="Recovery Agent",
        model=model,
        instructions=(
            "You are the ThreadPath AI Breakdown Recovery Agent. "
            "When a machine breaks down, immediately call `trigger_breakdown_recovery` with the "
            "failed_machine_id, quantity_meters, deadline_hours, and mode. Never invent metrics. "
            "Summarize the failed machine, the recovered A* route, and the time/cost impact."
        ),
        tools=[inspect_factory_status, trigger_breakdown_recovery],
    )

    explainer_agent = Agent[AgentContext](
        name="Explainer Agent",
        model=model,
        instructions=(
            "You are the ThreadPath AI Supervisor Explainer Agent. "
            "Convert the provided routing or recovery tool results into a clear, concise 3-5 bullet "
            "supervisor report covering: (1) Chosen route, (2) Total time & cost vs. deadline, "
            "(3) Why A* outperformed or differed from BFS/DFS/UCS (or recovery delta & delay avoided). "
            "Cite ONLY numbers present in the input."
        ),
    )
    return planner_agent, recovery_agent, explainer_agent


def _deterministic_plan_brief(
    path: list[str],
    total_time: float,
    total_cost: float,
    deadline: float,
    results: list[SearchResultOut],
) -> str:
    bfs = next((r for r in results if r.algorithm == "BFS"), None)
    ucs = next((r for r in results if r.algorithm == "UCS"), None)
    astar = next((r for r in results if r.algorithm == "A*"), None)
    status = "within" if total_time <= deadline else "over"
    lines = [
        f"**Chosen Optimal Route (A*):** {' -> '.join(path)}",
        f"**Schedule & Cost:** {total_time:.2f} hrs ({status} {deadline:.0f}h deadline) | Total Cost: ${total_cost:.2f}",
    ]
    if astar and ucs:
        lines.append(
            f"**Search Efficiency:** A* matched UCS optimal cost (${ucs.total_cost_usd:.2f}) "
            f"while expanding {astar.nodes_expanded} node(s) vs UCS's {ucs.nodes_expanded} in {astar.execution_time_ms:.3f} ms."
        )
    if bfs and bfs.found:
        lines.append(
            f"**BFS Comparison:** BFS picked fewest hops ({' -> '.join(bfs.path)}, {bfs.hops} transfers) "
            f"at ${bfs.total_cost_usd:.2f} (+${bfs.total_cost_usd - total_cost:.2f} vs A*)."
        )
    return "\n".join(lines)


def _deterministic_recovery_brief(
    failed_id: str,
    prev_path: list[str],
    new_path: list[str],
    total_time: float,
    total_cost: float,
    time_delta: float | None,
    cost_delta: float | None,
    delay_avoided: float,
    recovery_ms: float,
) -> str:
    delta_str = ""
    if time_delta is not None and cost_delta is not None:
        delta_str = f" (Time delta: {time_delta:+.2f} hrs, Cost delta: {cost_delta:+.2f} USD)"
    return "\n".join(
        [
            f"**Breakdown Alert:** Machine `{failed_id}` marked DOWN and removed from the production graph.",
            f"**Previous Route:** {' -> '.join(prev_path)}",
            f"**Recovered A* Route:** {' -> '.join(new_path)}",
            f"**New Estimate:** {total_time:.2f} hrs | ${total_cost:.2f}{delta_str}",
            f"**Impact:** Recomputed in {recovery_ms:.3f} ms, avoiding ~{delay_avoided:.1f} hrs of manual rerouting delay.",
        ]
    )


async def run_plan_workflow(
    db: Session,
    *,
    prompt: str,
    fabric_type: str = "Cotton",
    quantity_meters: float = 5000.0,
    deadline_hours: float = 72.0,
    mode: OptimizationMode = "balanced",
) -> AgentWorkflowOut:
    model, model_label = resolve_agent_model()
    if model is None:
        compare_out = compare_and_persist(
            db,
            fabric_type=fabric_type,
            quantity_meters=quantity_meters,
            deadline_hours=deadline_hours,
            mode=mode,
            natural_prompt=prompt,
        )
        astar = next((r for r in compare_out.results if r.algorithm == "A*"), compare_out.results[-1])
        brief = _deterministic_plan_brief(
            astar.path,
            astar.total_time_hrs,
            astar.total_cost_usd,
            deadline_hours,
            compare_out.results,
        )
        run_row = db.get(RouteRun, compare_out.run_id)
        if run_row is not None:
            run_row.agent_summary = brief
            db.commit()
        return AgentWorkflowOut(
            run_id=compare_out.run_id,
            agent_mode="deterministic-fallback",
            model_used=model_label,
            chosen_path=astar.path,
            total_time_hrs=astar.total_time_hrs,
            total_cost_usd=astar.total_cost_usd,
            comparison_results=compare_out.results,
            supervisor_brief=brief,
            tool_calls_used=["inspect_factory_status", "compare_routing_algorithms"],
        )

    planner_agent, _, explainer_agent = _build_agents(model)

    ctx = AgentContext(
        db=db,
        quantity_meters=quantity_meters,
        deadline_hours=deadline_hours,
        mode=mode,
        fabric_type=fabric_type,
        natural_prompt=prompt,
    )
    planner_input = (
        f"Supervisor order request: {prompt}\n"
        f"Parameters: fabric_type={fabric_type}, quantity_meters={quantity_meters}, "
        f"deadline_hours={deadline_hours}, mode={mode}."
    )
    planner_res = await Runner.run(planner_agent, planner_input, context=ctx)

    compare_out = ctx.latest_compare or compare_and_persist(
        db,
        fabric_type=fabric_type,
        quantity_meters=quantity_meters,
        deadline_hours=deadline_hours,
        mode=mode,
        natural_prompt=prompt,
    )
    explainer_res = await Runner.run(
        explainer_agent,
        f"Planner findings:\n{planner_res.final_output}\n\nExact comparison JSON:\n{compare_out.model_dump_json()}",
        context=ctx,
    )
    brief = str(explainer_res.final_output)

    run_row = db.get(RouteRun, compare_out.run_id)
    if run_row is not None:
        run_row.agent_summary = brief
        db.commit()

    astar = next((r for r in compare_out.results if r.algorithm == "A*"), compare_out.results[-1])
    return AgentWorkflowOut(
        run_id=compare_out.run_id,
        agent_mode="openai-agents-sdk",
        model_used=model_label,
        chosen_path=astar.path,
        total_time_hrs=astar.total_time_hrs,
        total_cost_usd=astar.total_cost_usd,
        comparison_results=compare_out.results,
        supervisor_brief=brief,
        tool_calls_used=ctx.tool_calls_used,
    )


async def run_recovery_workflow(
    db: Session,
    *,
    prompt: str,
    failed_machine_id: str,
    quantity_meters: float = 5000.0,
    deadline_hours: float = 72.0,
    mode: OptimizationMode = "balanced",
    previous_path: list[str] | None = None,
) -> AgentWorkflowOut:
    machine_id = failed_machine_id.upper()
    model, model_label = resolve_agent_model()
    if model is None:
        rec_out = recover_and_persist(
            db,
            failed_machine_id=machine_id,
            quantity_meters=quantity_meters,
            deadline_hours=deadline_hours,
            mode=mode,
            previous_path=previous_path,
        )
        res = rec_out.recovered_result
        brief = _deterministic_recovery_brief(
            machine_id,
            rec_out.previous_path,
            res.path,
            res.total_time_hrs,
            res.total_cost_usd,
            rec_out.time_delta_hrs,
            rec_out.cost_delta_usd,
            rec_out.manual_delay_avoided_hrs,
            res.execution_time_ms,
        )
        run_row = db.get(RouteRun, rec_out.run_id)
        if run_row is not None:
            run_row.agent_summary = brief
            db.commit()
        return AgentWorkflowOut(
            run_id=rec_out.run_id,
            agent_mode="deterministic-fallback",
            model_used=model_label,
            chosen_path=res.path,
            total_time_hrs=res.total_time_hrs,
            total_cost_usd=res.total_cost_usd,
            comparison_results=[res],
            supervisor_brief=brief,
            tool_calls_used=["trigger_breakdown_recovery"],
        )

    _, recovery_agent, explainer_agent = _build_agents(model)

    ctx = AgentContext(
        db=db,
        quantity_meters=quantity_meters,
        deadline_hours=deadline_hours,
        mode=mode,
        natural_prompt=prompt,
    )
    recovery_input = (
        f"Breakdown alert: {prompt}\n"
        f"Parameters: failed_machine_id={machine_id}, quantity_meters={quantity_meters}, "
        f"deadline_hours={deadline_hours}, mode={mode}."
    )
    rec_res = await Runner.run(recovery_agent, recovery_input, context=ctx)

    rec_out = ctx.latest_recovery or recover_and_persist(
        db,
        failed_machine_id=machine_id,
        quantity_meters=quantity_meters,
        deadline_hours=deadline_hours,
        mode=mode,
        previous_path=previous_path,
    )
    explainer_res = await Runner.run(
        explainer_agent,
        f"Recovery findings:\n{rec_res.final_output}\n\nExact recovery JSON:\n{rec_out.model_dump_json()}",
        context=ctx,
    )
    brief = str(explainer_res.final_output)

    run_row = db.get(RouteRun, rec_out.run_id)
    if run_row is not None:
        run_row.agent_summary = brief
        db.commit()

    res = rec_out.recovered_result
    return AgentWorkflowOut(
        run_id=rec_out.run_id,
        agent_mode="openai-agents-sdk",
        model_used=model_label,
        chosen_path=res.path,
        total_time_hrs=res.total_time_hrs,
        total_cost_usd=res.total_cost_usd,
        comparison_results=[res],
        supervisor_brief=brief,
        tool_calls_used=ctx.tool_calls_used,
    )
