from __future__ import annotations

import asyncio
import json
import logging
import os
import re
import time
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
    compute_plant_diagnostics,
    inspect_factory_status,
    scan_plant_bottlenecks,
    trigger_breakdown_recovery,
)
from app.config import (
    AVAILABLE_GEMINI_MODELS,
    Settings,
    get_settings,
    mask_secret,
)
from app.currency import pkr, pkr_payload, pkr_signed
from app.db.models import RouteRun
from app.engine.algorithms import astar_route
from app.engine.graph import FactoryGraph
from app.engine.models import OptimizationMode
from app.schemas.api import (
    AgentActionOut,
    AgentAskOut,
    AgentStatusOut,
    AgentWorkflowOut,
    ChatTurnIn,
    PlantDiagnosticsOut,
    SearchResultOut,
)
from app.services.routing_service import (
    MANUAL_REROUTE_BASELINE_HRS,
    SLA_PENALTY_USD_PER_HR,
    compare_and_persist,
    recover_and_persist,
)

logger = logging.getLogger(__name__)

AGENT_TIMEOUT_SECS = 40.0  # hard wall-clock budget for one agent run
AGENT_MAX_TURNS = 6  # a tool loop can never run away
LLM_MAX_RETRIES = 2  # the OpenAI client retries 429/5xx/network blips with exponential backoff
AGENT_MAX_CONCURRENT = 3  # at most 3 LLM runs at once, so a burst can't exhaust the API quota
ASK_CACHE_TTL_SECS = 45.0  # an identical question about an unchanged mill reuses the last answer

_agent_slots = asyncio.Semaphore(AGENT_MAX_CONCURRENT)
_ask_cache: dict[str, tuple[float, Any]] = {}


def _ask_cache_get(key: str) -> Any | None:
    hit = _ask_cache.get(key)
    if hit and time.monotonic() - hit[0] < ASK_CACHE_TTL_SECS:
        return hit[1]
    _ask_cache.pop(key, None)
    return None


def _ask_cache_put(key: str, value: Any) -> None:
    if len(_ask_cache) > 64:  # tiny bounded cache
        _ask_cache.clear()
    _ask_cache[key] = (time.monotonic(), value)


def _classify_llm_failure(exc: BaseException) -> str:
    """Turn an SDK/network failure into a short, supervisor-readable reason."""
    if isinstance(exc, (asyncio.TimeoutError, TimeoutError)):
        return f"The AI model took longer than {AGENT_TIMEOUT_SECS:.0f}s to respond"
    raw = str(exc)
    low = raw.lower()
    if "401" in raw or "403" in raw or "api key" in low or "permission" in low:
        return "Gemini rejected the API key (invalid or unauthorized)"
    if "429" in raw or "quota" in low or "resource_exhausted" in low or "rate" in low:
        return "Gemini quota / rate limit reached"
    if "404" in raw or "not found" in low:
        return "The selected Gemini model is unavailable for this key"
    if "max turns" in low or "maxturns" in low:
        return "The agent exceeded its tool-call budget"
    if "timed out" in low or "timeout" in low or "connect" in low:
        return "Could not reach the Gemini API (network issue)"
    return f"The AI model call failed ({type(exc).__name__})"


async def _run_agent(agent: Any, user_input: str, ctx: AgentContext) -> Any:
    """Run one agent: limited concurrency, hard timeout, bounded tool loop, and a timing log line."""
    started = time.perf_counter()
    outcome = "ok"
    try:
        async with _agent_slots:
            return await asyncio.wait_for(
                Runner.run(agent, user_input, context=ctx, max_turns=AGENT_MAX_TURNS),
                timeout=AGENT_TIMEOUT_SECS,
            )
    except BaseException as exc:
        outcome = type(exc).__name__
        raise
    finally:
        logger.info(
            "agent_run agent=%s outcome=%s latency_ms=%.0f tools=%s",
            getattr(agent, "name", "?"),
            outcome,
            (time.perf_counter() - started) * 1000.0,
            ",".join(ctx.tool_calls_used) or "-",
        )

GEMINI_OPENAI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/"
GROQ_OPENAI_BASE_URL = "https://api.groq.com/openai/v1"
OPENROUTER_OPENAI_BASE_URL = "https://openrouter.ai/api/v1"

_GREETING_RE = re.compile(
    r"^\s*(hi|hello|hey|yo|hlo|salam|assalam[\w\s-]*|good\s+(morning|afternoon|evening)|help|who\s+are\s+you|what\s+can\s+you\s+do)\b[!.? ]*$",
    re.IGNORECASE,
)
_MACHINE_RE = re.compile(r"\b(S[12]|W[1-4]|D[1-3]|DF1|F[12]|P[12])\b", re.IGNORECASE)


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
            timeout=25.0,
            max_retries=LLM_MAX_RETRIES,
        )
        return OpenAIChatCompletionsModel(model=model_name, openai_client=client), f"gemini:{model_name}"

    if provider == "groq" and _is_real_key(cfg.groq_api_key):
        set_tracing_disabled(True)
        model_name = cfg.llm_model.strip() or cfg.groq_model
        client = AsyncOpenAI(
            api_key=cfg.groq_api_key.strip(),
            base_url=GROQ_OPENAI_BASE_URL,
            timeout=25.0,
            max_retries=LLM_MAX_RETRIES,
        )
        return OpenAIChatCompletionsModel(model=model_name, openai_client=client), f"groq:{model_name}"

    if provider == "openrouter" and _is_real_key(cfg.openrouter_api_key):
        set_tracing_disabled(True)
        model_name = cfg.llm_model.strip() or cfg.openrouter_model
        client = AsyncOpenAI(
            api_key=cfg.openrouter_api_key.strip(),
            base_url=OPENROUTER_OPENAI_BASE_URL,
            timeout=25.0,
            max_retries=LLM_MAX_RETRIES,
        )
        return OpenAIChatCompletionsModel(model=model_name, openai_client=client), f"openrouter:{model_name}"

    if provider == "custom" and cfg.llm_base_url.strip():
        set_tracing_disabled(True)
        model_name = cfg.llm_model.strip() or "llama3.1"
        client = AsyncOpenAI(
            api_key=(cfg.llm_api_key.strip() or "local"),
            base_url=cfg.llm_base_url.strip(),
            timeout=25.0,
            max_retries=LLM_MAX_RETRIES,
        )
        return OpenAIChatCompletionsModel(model=model_name, openai_client=client), f"custom:{model_name}"

    if provider == "openai" and _is_real_key(cfg.openai_api_key):
        os.environ["OPENAI_API_KEY"] = cfg.openai_api_key.strip()
        set_tracing_disabled(False)
        model_name = cfg.llm_model.strip() or cfg.openai_model
        return model_name, f"openai:{model_name}"

    return None, "deterministic"


async def probe_gemini_connection(api_key: str, model_name: str) -> tuple[bool, float | None, str]:
    """Perform a lightweight live completion check against Google's Gemini endpoint."""
    started = time.perf_counter()
    try:
        client = AsyncOpenAI(
            api_key=api_key.strip(),
            base_url=GEMINI_OPENAI_BASE_URL,
            timeout=12.0,
        )
        await client.chat.completions.create(
            model=model_name,
            max_tokens=8,
            messages=[{"role": "user", "content": "Reply with OK."}],
        )
        latency = round((time.perf_counter() - started) * 1000.0, 1)
        return True, latency, f"Verified live connection to {model_name}."
    except Exception as exc:  # noqa: BLE001
        latency = round((time.perf_counter() - started) * 1000.0, 1)
        raw = str(exc)
        lowered = raw.lower()
        if "401" in raw or "403" in raw or "api_key_invalid" in lowered or "api key not valid" in lowered:
            msg = "Google rejected this Gemini API key (invalid or unauthorized)."
        elif "429" in raw or "quota" in lowered or "resource_exhausted" in lowered:
            msg = "Gemini key is valid in format but exceeded current API quota (429)."
        elif "404" in raw or "not found" in lowered:
            msg = f"Model '{model_name}' was not found or is unavailable for this key."
        else:
            msg = f"Connection check failed: {raw[:140]}"
        return False, latency, msg


MONEY_RULE = (
    " All money is in Pakistani rupees (PKR). Data fields ending in _pkr are rupees: write them like "
    "'Rs 363,440'. Never use dollars or the $ sign."
)


def _build_agents(model: Any) -> tuple[Agent[AgentContext], Agent[AgentContext], Agent[AgentContext]]:
    planner_agent = Agent[AgentContext](
        name="Planner Agent",
        model=model,
        instructions=(
            "You are the ThreadPath AI Production Planner Agent for a textile factory. "
            "Always call `inspect_factory_status` and `compare_routing_algorithms` using the order's "
            "quantity_meters, deadline_hours, and mode. Never invent machine IDs, times, or costs. "
            "Return a concise JSON-free summary of the optimal A* route and how BFS/DFS/UCS compared."
            + MONEY_RULE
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
            + MONEY_RULE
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
            + MONEY_RULE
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
        f"**Schedule & Cost:** {total_time:.2f} hrs ({status} {deadline:.0f}h deadline) | Total Cost: {pkr(total_cost)}",
    ]
    if astar and ucs:
        lines.append(
            f"**Search Efficiency:** A* matched UCS optimal cost ({pkr(ucs.total_cost_usd)}) "
            f"while expanding {astar.nodes_expanded} node(s) vs UCS's {ucs.nodes_expanded} in {astar.execution_time_ms:.3f} ms."
        )
    if bfs and bfs.found:
        lines.append(
            f"**BFS Comparison:** BFS picked fewest hops ({' -> '.join(bfs.path)}, {bfs.hops} transfers) "
            f"at {pkr(bfs.total_cost_usd)} (+{pkr(bfs.total_cost_usd - total_cost)} vs A*)."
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
        delta_str = f" (Time delta: {time_delta:+.2f} hrs, Cost delta: {pkr_signed(cost_delta)})"
    return "\n".join(
        [
            f"**Breakdown Alert:** Machine `{failed_id}` marked DOWN and removed from the production graph.",
            f"**Previous Route:** {' -> '.join(prev_path)}",
            f"**Recovered A* Route:** {' -> '.join(new_path)}",
            f"**New Estimate:** {total_time:.2f} hrs | {pkr(total_cost)}{delta_str}",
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
    fallback_reason: str | None = None
    ctx = AgentContext(
        db=db,
        quantity_meters=quantity_meters,
        deadline_hours=deadline_hours,
        mode=mode,
        fabric_type=fabric_type,
        natural_prompt=prompt,
    )

    if model is not None:
        try:
            planner_agent, _, explainer_agent = _build_agents(model)
            planner_input = (
                f"Supervisor order request: {prompt}\n"
                f"Parameters: fabric_type={fabric_type}, quantity_meters={quantity_meters}, "
                f"deadline_hours={deadline_hours}, mode={mode}."
            )
            planner_res = await _run_agent(planner_agent, planner_input, ctx)
            compare_out = ctx.latest_compare or compare_and_persist(
                db,
                fabric_type=fabric_type,
                quantity_meters=quantity_meters,
                deadline_hours=deadline_hours,
                mode=mode,
                natural_prompt=prompt,
            )
            ctx.latest_compare = compare_out
            explainer_res = await _run_agent(
                explainer_agent,
                f"Planner findings:\n{planner_res.final_output}\n\nExact comparison JSON:\n{compare_out.model_dump_json()}",
                ctx,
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
                tool_calls_used=ctx.tool_calls_used or ["inspect_factory_status", "compare_routing_algorithms"],
            )
        except Exception as exc:  # noqa: BLE001
            fallback_reason = _classify_llm_failure(exc)
            logger.warning("Planner workflow fell back to deterministic: %s (%s)", fallback_reason, exc)

    # Reuse the run the planner tool already persisted, if any — never write it twice.
    compare_out = ctx.latest_compare or compare_and_persist(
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
        model_used="deterministic",
        chosen_path=astar.path,
        total_time_hrs=astar.total_time_hrs,
        total_cost_usd=astar.total_cost_usd,
        comparison_results=compare_out.results,
        supervisor_brief=brief,
        tool_calls_used=ctx.tool_calls_used or ["inspect_factory_status", "compare_routing_algorithms"],
        fallback_reason=fallback_reason,
    )


async def run_recovery_workflow(
    db: Session,
    *,
    prompt: str,
    failed_machine_id: str,
    fabric_type: str = "Cotton",
    quantity_meters: float = 5000.0,
    deadline_hours: float = 72.0,
    mode: OptimizationMode = "balanced",
    peak_tariff: bool = False,
    previous_path: list[str] | None = None,
) -> AgentWorkflowOut:
    machine_id = failed_machine_id.upper()
    model, model_label = resolve_agent_model()
    fallback_reason: str | None = None
    ctx = AgentContext(
        db=db,
        quantity_meters=quantity_meters,
        deadline_hours=deadline_hours,
        mode=mode,
        fabric_type=fabric_type,
        natural_prompt=prompt,
        peak_tariff=peak_tariff,
        previous_path=previous_path,
    )

    def _recover() -> Any:
        return recover_and_persist(
            db,
            failed_machine_id=machine_id,
            fabric_type=fabric_type,
            quantity_meters=quantity_meters,
            deadline_hours=deadline_hours,
            mode=mode,
            peak_tariff=peak_tariff,
            previous_path=previous_path,
        )

    if model is not None:
        try:
            _, recovery_agent, explainer_agent = _build_agents(model)
            recovery_input = (
                f"Breakdown alert: {prompt}\n"
                f"Parameters: failed_machine_id={machine_id}, quantity_meters={quantity_meters}, "
                f"deadline_hours={deadline_hours}, mode={mode}."
            )
            rec_res = await _run_agent(recovery_agent, recovery_input, ctx)
            rec_out = ctx.latest_recovery or _recover()
            ctx.latest_recovery = rec_out
            explainer_res = await _run_agent(
                explainer_agent,
                f"Recovery findings:\n{rec_res.final_output}\n\nExact recovery JSON:\n{rec_out.model_dump_json()}",
                ctx,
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
                tool_calls_used=ctx.tool_calls_used or ["trigger_breakdown_recovery"],
                recovery=rec_out,
            )
        except Exception as exc:  # noqa: BLE001
            fallback_reason = _classify_llm_failure(exc)
            logger.warning("Recovery workflow fell back to deterministic: %s (%s)", fallback_reason, exc)

    # If the recovery tool already marked the machine DOWN and persisted the run, reuse it:
    # recomputing now would double-log the incident and lose the real "before" baseline.
    rec_out = ctx.latest_recovery or _recover()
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
        model_used="deterministic",
        chosen_path=res.path,
        total_time_hrs=res.total_time_hrs,
        total_cost_usd=res.total_cost_usd,
        comparison_results=[res],
        supervisor_brief=brief,
        tool_calls_used=ctx.tool_calls_used or ["trigger_breakdown_recovery"],
        fallback_reason=fallback_reason,
        recovery=rec_out,
    )


def get_agent_status(settings: Settings | None = None) -> AgentStatusOut:
    cfg = settings or get_settings()
    model, label = resolve_agent_model(cfg)
    return AgentStatusOut(
        configured_provider=cfg.llm_provider,
        active_model=label,
        gemini_model=cfg.gemini_model,
        gemini_configured=_is_real_key(cfg.gemini_api_key),
        masked_key=mask_secret(cfg.gemini_api_key),
        sdk_ready=model is not None,
        available_models=list(AVAILABLE_GEMINI_MODELS),
    )


def _classify_copilot_intent(question: str) -> str:
    q = question.strip().lower()
    if _GREETING_RE.match(q):
        return "greeting"
    if any(w in q for w in ("break", "down", "fail", "fault", "crash", "recover", "bypass", "offline")):
        return "breakdown_sim"
    if any(w in q for w in ("compare", "bfs", "dfs", "ucs", "a*", "tradeoff", "algorithm", "nodes")):
        return "comparison"
    if any(w in q for w in ("risk", "bottleneck", "maintenance", "service", "queue", "warning", "alert", "radar")):
        return "bottleneck_scan"
    return "route_advice"


def _extract_machine_id(question: str) -> str | None:
    match = _MACHINE_RE.search(question)
    return match.group(1).upper() if match else None


def _simulate_non_destructive_bypass(
    machine_id: str,
    fabric_type: str,
    quantity_meters: float,
    mode: OptimizationMode,
) -> tuple[list[str], float, float] | None:
    graph = FactoryGraph.with_down_machines(
        {machine_id},
        quantity_meters=quantity_meters,
        mode=mode,
        fabric_type=fabric_type,
    )
    res = astar_route(graph)
    if not res.found:
        return None
    return res.path, res.total_time_hrs, res.total_cost_usd


def _build_suggested_actions(
    diagnostics: PlantDiagnosticsOut,
    intent: str,
    target_machine: str | None,
    gemini_ready: bool,
) -> list[AgentActionOut]:
    actions: list[AgentActionOut] = [
        AgentActionOut(type="apply_route", label="Lock A* Route on Map"),
    ]
    sim_target = target_machine or diagnostics.preemptive_bypass_machine or "W2"
    actions.append(
        AgentActionOut(
            type="simulate_breakdown",
            label=f"Simulate {sim_target} Breakdown Live",
            machine_id=sim_target,
        )
    )
    if intent in ("comparison", "greeting", "route_advice"):
        actions.append(
            AgentActionOut(type="open_algorithms", label="Open 4-Engine Comparison")
        )
    if not gemini_ready:
        actions.append(
            AgentActionOut(type="configure_key", label="Connect Live Gemini API Key")
        )
    return actions[:4]


async def run_advisor_workflow(
    db: Session,
    *,
    question: str,
    fabric_type: str = "Export Cotton",
    quantity_meters: float = 5000.0,
    deadline_hours: float = 42.0,
    mode: OptimizationMode = "balanced",
    history: list[ChatTurnIn] | None = None,
) -> AgentAskOut:
    """Interactive Multi-Turn Supervisor AI Copilot powered by Gemini + deterministic graph tools."""
    started = time.perf_counter()
    intent = _classify_copilot_intent(question)
    target_machine = _extract_machine_id(question)

    diagnostics = compute_plant_diagnostics(
        db,
        fabric_type=fabric_type,
        quantity_meters=quantity_meters,
        mode=mode,
    )
    compare_out = compare_and_persist(
        db,
        fabric_type=fabric_type,
        quantity_meters=quantity_meters,
        deadline_hours=deadline_hours,
        mode=mode,
        natural_prompt=question,
        persist=False,  # chat is read-only: never create phantom orders/runs
    )
    astar = next((r for r in compare_out.results if r.algorithm == "A*"), compare_out.results[-1])
    ucs = next((r for r in compare_out.results if r.algorithm == "UCS"), None)
    bfs = next((r for r in compare_out.results if r.algorithm == "BFS"), None)
    dfs = next((r for r in compare_out.results if r.algorithm == "DFS"), None)

    sim_target = target_machine or diagnostics.preemptive_bypass_machine
    sim_bypass = (
        _simulate_non_destructive_bypass(sim_target, fabric_type, quantity_meters, mode)
        if sim_target and intent == "breakdown_sim"
        else None
    )

    model, model_label = resolve_agent_model()
    suggested_actions = _build_suggested_actions(
        diagnostics, intent, target_machine, gemini_ready=model is not None
    )

    fallback_reason: str | None = None
    total_units = diagnostics.operational_count + diagnostics.down_count
    # Path the UI may lock onto the map: the bypass for what-if questions, else the live optimum.
    advised_path = sim_bypass[0] if sim_bypass else astar.path

    if model is not None:
        advisor_agent = Agent[AgentContext](
            name="Supervisor Advisor Agent",
            model=model,
            instructions=(
                "You are the ThreadPath AI Textile Mill Advisor powered by Google Gemini. "
                "Be conversational, concise and executive. The message contains a GROUNDING block of live, "
                "tool-verified facts — treat it as authoritative and answer directly from it. "
                "Call a tool ONLY when the supervisor asks for data the GROUNDING block lacks "
                "(e.g. a specific stage's queues). NEVER invent machine IDs, times, costs or OEE numbers. "
                "If greeted, greet warmly, cite the plant pulse and suggest 2-3 things you can do. "
                "Format: short Markdown bullets with bold labels (e.g. **Optimal Route:** ...). "
                "Keep answers under ~150 words unless asked for detail."
                + MONEY_RULE
            ),
            tools=[inspect_factory_status, compare_routing_algorithms, scan_plant_bottlenecks],
        )
        ctx = AgentContext(
            db=db,
            quantity_meters=quantity_meters,
            deadline_hours=deadline_hours,
            mode=mode,
            fabric_type=fabric_type,
            natural_prompt=question,
            persist_runs=False,
        )
        history_block = ""
        if history:
            recent = history[-6:]
            history_lines = [f"{turn.role.upper()}: {turn.content}" for turn in recent]
            history_block = "Recent conversation:\n" + "\n".join(history_lines) + "\n\n"

        grounding: dict[str, Any] = {
            "active_batch": {
                "fabric_type": fabric_type,
                "quantity_meters": quantity_meters,
                "deadline_hours": deadline_hours,
                "mode": mode,
            },
            "plant": {
                "operational_units": diagnostics.operational_count,
                "down_units": diagnostics.down_count,
                "oee_pct": diagnostics.plant_oee_pct,
                "risk": f"{diagnostics.risk_level} ({diagnostics.risk_score}/100)",
            },
            "engines": [
                {
                    "algorithm": r.algorithm,
                    "path": r.path,
                    "time_hrs": r.total_time_hrs,
                    "cost_usd": r.total_cost_usd,
                    "nodes_expanded": r.nodes_expanded,
                    "hops": r.hops,
                }
                for r in (astar, ucs, bfs, dfs)
                if r is not None
            ],
            "top_alerts": [
                {
                    "machine": a.machine_id,
                    "severity": a.severity,
                    "title": a.title,
                    "action": a.recommendation,
                }
                for a in diagnostics.alerts[:5]
            ],
            "preemptive_bypass": {
                "machine": diagnostics.preemptive_bypass_machine,
                "path": diagnostics.preemptive_bypass_path,
                "time_hrs": diagnostics.preemptive_time_hrs,
                "cost_usd": diagnostics.preemptive_cost_usd,
            },
        }
        if sim_bypass and sim_target:
            grounding["what_if_machine_down"] = {
                "machine": sim_target,
                "bypass_path": sim_bypass[0],
                "time_hrs": sim_bypass[1],
                "cost_usd": sim_bypass[2],
                "time_delta_hrs": round(sim_bypass[1] - astar.total_time_hrs, 2),
                "cost_delta_usd": round(sim_bypass[2] - astar.total_cost_usd, 2),
                "within_deadline": sim_bypass[1] <= deadline_hours,
                "sla_penalty_avoided_usd": round(MANUAL_REROUTE_BASELINE_HRS * SLA_PENALTY_USD_PER_HR, 2),
                "note": "Simulation only — the machine is NOT actually marked down.",
            }
        # Same question + same chat + same mill state => same answer. Reuse it for a short time
        # instead of paying for (and waiting on) another LLM call.
        cache_key = json.dumps(
            [question.strip().lower(), history_block, model_label, grounding], sort_keys=True, default=str
        )
        cached = _ask_cache_get(cache_key)
        if cached is not None:
            logger.info("agent_run agent=advisor outcome=cache_hit")
            return cached.model_copy(update={"latency_ms": round((time.perf_counter() - started) * 1000.0, 1)})
        try:
            res = await _run_agent(
                advisor_agent,
                f"{history_block}Supervisor message: {question}\n\nGROUNDING:\n{json.dumps(pkr_payload(grounding))}",
                ctx,
            )
            latency = round((time.perf_counter() - started) * 1000.0, 1)
            answer_out = AgentAskOut(
                agent_mode="openai-agents-sdk",
                model_used=model_label,
                answer=str(res.final_output),
                intent=intent,
                latency_ms=latency,
                tool_calls_used=list(
                    dict.fromkeys(["scan_plant_bottlenecks", "compare_routing_algorithms", *ctx.tool_calls_used])
                ),
                suggested_path=advised_path,
                suggested_actions=suggested_actions,
                diagnostics=diagnostics,
            )
            _ask_cache_put(cache_key, answer_out)
            return answer_out
        except Exception as exc:  # noqa: BLE001
            fallback_reason = _classify_llm_failure(exc)
            logger.warning("Advisor fell back to deterministic: %s (%s)", fallback_reason, exc)

    # Smart Intent-Aware Deterministic Copilot Response
    tools_used = ["scan_plant_bottlenecks", "compare_routing_algorithms"]
    suggested_path = advised_path

    if intent == "greeting":
        alert_count = len(diagnostics.alerts)
        top_alert = diagnostics.alerts[0].title if diagnostics.alerts else "All machines nominal"
        answer = "\n".join(
            [
                "**Hello! ThreadPath AI Supervisor Copilot is online.**",
                f"- **Live Mill Pulse:** {diagnostics.operational_count}/{total_units} units operational · **{diagnostics.plant_oee_pct:.1f}% OEE** · Risk Score **{diagnostics.risk_score}/100** ({diagnostics.risk_level.upper()}).",
                f"- **Active Order ({fabric_type} · {quantity_meters:,.0f}m):** Best A* route is `{' -> '.join(astar.path)}` in **{astar.total_time_hrs:.2f} hrs** (`{pkr(astar.total_cost_usd)}`).",
                f"- **Priority Watch:** {alert_count} active item(s) — top flag: *{top_alert}*.",
                "- **Ask me next:** Try asking to compare A* vs BFS/UCS/DFS, simulate a `W2` breakdown, or connect your Gemini API key above for full natural-language reasoning.",
            ]
        )
    elif intent == "breakdown_sim":
        tools_used.append("simulate_breakdown_recovery")
        fault_id = sim_target or "W2"
        if sim_bypass:
            delta_t = sim_bypass[1] - astar.total_time_hrs
            delta_c = sim_bypass[2] - astar.total_cost_usd
            sla_status = "within" if sim_bypass[1] <= deadline_hours else "over"
            answer = "\n".join(
                [
                    f"**What-If Fault Simulation: Machine {fault_id} Offline**",
                    f"- **Recovered A* Bypass:** `{' -> '.join(sim_bypass[0])}`",
                    f"- **Schedule & Cost Impact:** **{sim_bypass[1]:.2f} hrs** ({delta_t:+.2f}h vs nominal, {sla_status} {deadline_hours:.0f}h cutoff) | **{pkr(sim_bypass[2])}** ({pkr_signed(delta_c)}).",
                    f"- **SLA Protection:** Avoids ~{MANUAL_REROUTE_BASELINE_HRS:.1f}h manual floor downtime and **{pkr(MANUAL_REROUTE_BASELINE_HRS * SLA_PENALTY_USD_PER_HR)}** late-shipment penalty.",
                    f"- **Next Step:** Click **Simulate {fault_id} Breakdown Live** below to trigger persistence on the Factory Map.",
                ]
            )
        else:
            answer = "\n".join(
                [
                    f"**Fault Simulation ({fault_id})**",
                    f"- Machine `{fault_id}` leaves no valid alternative path for `{fabric_type}` at {quantity_meters:,.0f}m without restoring upstream capacity.",
                ]
            )
    elif intent == "comparison":
        comp_lines = [
            f"**4-Engine Algorithm Benchmark ({fabric_type} · {quantity_meters:,.0f}m)**",
        ]
        for res in (astar, ucs, bfs, dfs):
            if res is None:
                continue
            comp_lines.append(
                f"- **{res.algorithm}:** `{' -> '.join(res.path)}` — **{res.total_time_hrs:.2f} hrs** | **{pkr(res.total_cost_usd)}** | {res.nodes_expanded} nodes | {res.hops} hops"
            )
        if ucs and bfs:
            comp_lines.append(
                f"- **Why A* Wins:** Matches UCS optimal cost (`{pkr(ucs.total_cost_usd)}`) while checking **{ucs.nodes_expanded - astar.nodes_expanded} fewer nodes**, and saves **{pkr(bfs.total_cost_usd - astar.total_cost_usd)}** over BFS shortest-hop routing."
            )
        answer = "\n".join(comp_lines)
    else:
        alert_lines = [
            f"- **{a.machine_id} ({a.severity.upper()}):** {a.title} — {a.recommendation}"
            for a in diagnostics.alerts[:3]
        ] or [f"- All {total_units} physical machines are balanced with low risk."]
        bypass_note = (
            f"Pre-emptive A* bypass around `{diagnostics.preemptive_bypass_machine}`: "
            f"`{' -> '.join(diagnostics.preemptive_bypass_path)}` "
            f"({diagnostics.preemptive_time_hrs:.2f}h, {pkr(diagnostics.preemptive_cost_usd)})."
            if diagnostics.preemptive_bypass_path
            and diagnostics.preemptive_time_hrs is not None
            and diagnostics.preemptive_cost_usd is not None
            else ""
        )
        comp_note = ""
        if ucs and bfs and astar.found:
            comp_note = (
                f"A* matched UCS optimal cost ({pkr(ucs.total_cost_usd)}) in "
                f"**{astar.nodes_expanded} nodes** vs UCS's {ucs.nodes_expanded}, "
                f"while BFS shortest-hop route (`{' -> '.join(bfs.path)}`) costs {pkr(bfs.total_cost_usd)}."
            )
        answer = "\n".join(
            [
                f"**Supervisor Copilot Assessment ({fabric_type} · {quantity_meters:,.0f}m)**",
                f"- **Optimal A* Route:** `{' -> '.join(astar.path)}` (**{astar.total_time_hrs:.2f} hrs** | **{pkr(astar.total_cost_usd)}** | OEE **{diagnostics.plant_oee_pct:.1f}%**)",
                *(["- **Algorithm Proof:** " + comp_note] if comp_note else []),
                *alert_lines,
                *(["- **Recommended Action:** " + bypass_note] if bypass_note else []),
            ]
        )

    latency = round((time.perf_counter() - started) * 1000.0, 1)
    return AgentAskOut(
        agent_mode="deterministic-fallback",
        model_used="deterministic",
        answer=answer,
        intent=intent,
        latency_ms=latency,
        tool_calls_used=tools_used,
        suggested_path=suggested_path,
        suggested_actions=suggested_actions,
        diagnostics=diagnostics,
        fallback_reason=fallback_reason,
    )

