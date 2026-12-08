from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.api import WorkOrderCreateIn, WorkOrderOut, WorkOrderRecoverIn
from app.services.order_service import (
    advance_work_order,
    create_work_order,
    list_work_orders,
    recover_work_order,
)

router = APIRouter(prefix="/api/orders", tags=["work-orders"])


@router.get("", response_model=list[WorkOrderOut])
def get_orders(db: Session = Depends(get_db)) -> list[WorkOrderOut]:
    return list_work_orders(db)


@router.post("", response_model=WorkOrderOut)
def create_order_endpoint(
    payload: WorkOrderCreateIn,
    db: Session = Depends(get_db),
) -> WorkOrderOut:
    try:
        return create_work_order(db, payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/{order_id}/advance", response_model=WorkOrderOut)
def advance_order_endpoint(
    order_id: int,
    db: Session = Depends(get_db),
) -> WorkOrderOut:
    try:
        return advance_work_order(db, order_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/{order_id}/recover")
def recover_order_endpoint(
    order_id: int,
    payload: WorkOrderRecoverIn,
    db: Session = Depends(get_db),
) -> dict:
    try:
        order_out, recovery = recover_work_order(
            db, order_id, failed_machine_id=payload.failed_machine_id
        )
        return {"order": order_out.model_dump(), "recovery": recovery}
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
