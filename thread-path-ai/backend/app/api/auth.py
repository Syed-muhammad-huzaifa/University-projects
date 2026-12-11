from __future__ import annotations

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import User
from app.db.seed import ensure_seeded
from app.db.session import get_db
from app.schemas.api import AuthTokenOut, LoginIn, RegisterIn, UserOut
from app.services.auth_service import (
    create_access_token,
    decode_access_token,
    ensure_demo_user,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["authentication"])


def _to_user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        plant_name=user.plant_name,
        created_at=user.created_at,
    )


def get_current_user_required(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token.")
    token = authorization.split(" ", 1)[1].strip()
    claims = decode_access_token(token)
    if claims is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token.")
    user = db.get(User, int(claims["sub"]))
    if user is None:
        raise HTTPException(status_code=401, detail="User account no longer exists.")
    return user


@router.post("/register", response_model=AuthTokenOut)
def register(payload: RegisterIn, db: Session = Depends(get_db)) -> AuthTokenOut:
    ensure_seeded(db)
    normalized_email = payload.email.strip().lower()
    if "@" not in normalized_email:
        raise HTTPException(status_code=400, detail="Valid email address is required.")
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise HTTPException(status_code=409, detail="Email is already registered.")
    user = User(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        role=payload.role,
        plant_name=payload.plant_name.strip(),
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return AuthTokenOut(access_token=create_access_token(user), user=_to_user_out(user))


@router.post("/login", response_model=AuthTokenOut)
def login(payload: LoginIn, db: Session = Depends(get_db)) -> AuthTokenOut:
    ensure_seeded(db)
    normalized_email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    return AuthTokenOut(access_token=create_access_token(user), user=_to_user_out(user))


@router.post("/demo", response_model=AuthTokenOut)
def demo_login(db: Session = Depends(get_db)) -> AuthTokenOut:
    ensure_seeded(db)
    user = ensure_demo_user(db)
    return AuthTokenOut(access_token=create_access_token(user), user=_to_user_out(user))


@router.get("/me", response_model=UserOut)
def read_me(current_user: User = Depends(get_current_user_required)) -> UserOut:
    return _to_user_out(current_user)
