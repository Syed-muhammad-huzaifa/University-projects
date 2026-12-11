from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.agents.tools import compute_plant_diagnostics
from app.agents.workflow import (
    get_agent_status,
    probe_gemini_connection,
    run_advisor_workflow,
    run_plan_workflow,
    run_recovery_workflow,
)
from app.api.auth import get_current_user_required
from app.config import AVAILABLE_GEMINI_MODELS, get_settings, update_runtime_ai_config
from app.db.models import User
from app.db.session import get_db
from app.engine.models import OptimizationMode
from app.schemas.api import (
    AgentAskIn,
    AgentAskOut,
    AgentConfigIn,
    AgentConfigOut,
    AgentPlanIn,
    AgentRecoverIn,
    AgentStatusOut,
    AgentWorkflowOut,
    PlantDiagnosticsOut,
)

router = APIRouter(prefix="/api/agents", tags=["ai-agents"])


@router.get("/status", response_model=AgentStatusOut)
def agent_status_endpoint() -> AgentStatusOut:
    return get_agent_status()


@router.get("/config", response_model=AgentStatusOut)
def get_agent_config_endpoint(
    current_user: User = Depends(get_current_user_required),
) -> AgentStatusOut:
    _ = current_user
    return get_agent_status()


@router.post("/config", response_model=AgentConfigOut)
async def update_agent_config_endpoint(
    payload: AgentConfigIn,
    current_user: User = Depends(get_current_user_required),
) -> AgentConfigOut:
    _ = current_user
    if payload.gemini_model not in AVAILABLE_GEMINI_MODELS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported Gemini model '{payload.gemini_model}'. Choose one of {', '.join(AVAILABLE_GEMINI_MODELS)}.",
        )

    if payload.clear_key:
        update_runtime_ai_config(
            clear_key=True,
            gemini_model=payload.gemini_model,
            persist_env=True,
        )
        status = get_agent_status()
        return AgentConfigOut(
            **status.model_dump(),
            verified=False,
            latency_ms=None,
            message="Gemini API key cleared. Deterministic tool-grounded fallback is active.",
        )

    cfg = get_settings()
    incoming_key = (payload.gemini_api_key or "").strip()
    effective_key = incoming_key or cfg.gemini_api_key.strip()
    if not effective_key:
        raise HTTPException(
            status_code=400,
            detail="Please enter a Google Gemini API key (e.g. AIza...).",
        )

    verified = False
    latency_ms: float | None = None
    message = f"Saved {payload.gemini_model} configuration."

    if payload.verify_connection:
        verified, latency_ms, message = await probe_gemini_connection(
            effective_key, payload.gemini_model
        )
        if not verified:
            status = get_agent_status()
            return AgentConfigOut(
                **status.model_dump(),
                verified=False,
                latency_ms=latency_ms,
                message=message,
            )

    update_runtime_ai_config(
        gemini_api_key=incoming_key or None,
        gemini_model=payload.gemini_model,
        persist_env=True,
    )
    status = get_agent_status()
    return AgentConfigOut(
        **status.model_dump(),
        verified=verified if payload.verify_connection else status.gemini_configured,
        latency_ms=latency_ms,
        message=message,
    )


@router.get("/diagnostics", response_model=PlantDiagnosticsOut)
def agent_diagnostics_endpoint(
    fabric_type: str = "Export Cotton",
    quantity_meters: float = 5000.0,
    mode: OptimizationMode = "balanced",
    db: Session = Depends(get_db),
) -> PlantDiagnosticsOut:
    return compute_plant_diagnostics(
        db,
        fabric_type=fabric_type,
        quantity_meters=quantity_meters,
        mode=mode,
    )


@router.post("/ask", response_model=AgentAskOut)
async def agent_ask_endpoint(
    payload: AgentAskIn,
    db: Session = Depends(get_db),
) -> AgentAskOut:
    return await run_advisor_workflow(
        db,
        question=payload.question,
        fabric_type=payload.fabric_type,
        quantity_meters=payload.quantity_meters,
        deadline_hours=payload.deadline_hours,
        mode=payload.mode,
        history=payload.history,
    )


@router.post("/plan", response_model=AgentWorkflowOut)
async def agent_plan_endpoint(
    payload: AgentPlanIn,
    db: Session = Depends(get_db),
) -> AgentWorkflowOut:
    return await run_plan_workflow(
        db,
        prompt=payload.prompt,
        fabric_type=payload.fabric_type,
        quantity_meters=payload.quantity_meters,
        deadline_hours=payload.deadline_hours,
        mode=payload.mode,
    )


@router.post("/recover", response_model=AgentWorkflowOut)
async def agent_recover_endpoint(
    payload: AgentRecoverIn,
    db: Session = Depends(get_db),
) -> AgentWorkflowOut:
    machine_id = payload.failed_machine_id.upper()
    if machine_id in {"START", "END"}:
        raise HTTPException(status_code=400, detail="Virtual terminal nodes cannot fail.")
    try:
        return await run_recovery_workflow(
            db,
            prompt=payload.prompt,
            failed_machine_id=machine_id,
            fabric_type=payload.fabric_type,
            quantity_meters=payload.quantity_meters,
            deadline_hours=payload.deadline_hours,
            mode=payload.mode,
            peak_tariff=payload.peak_tariff,
            previous_path=payload.previous_path,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
