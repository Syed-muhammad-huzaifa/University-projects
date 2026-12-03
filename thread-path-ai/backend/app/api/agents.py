from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.agents.workflow import run_plan_workflow, run_recovery_workflow
from app.db.session import get_db
from app.schemas.api import AgentPlanIn, AgentRecoverIn, AgentWorkflowOut

router = APIRouter(prefix="/api/agents", tags=["ai-agents"])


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
            quantity_meters=payload.quantity_meters,
            deadline_hours=payload.deadline_hours,
            mode=payload.mode,
            previous_path=payload.previous_path,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
