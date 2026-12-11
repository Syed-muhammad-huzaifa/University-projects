from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import time

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import User

DEMO_SUPERVISOR_EMAIL = "supervisor@threadpath.ai"
DEMO_SUPERVISOR_PASS = "ThreadPath@2026"


def hash_password(password: str) -> str:
    """Hash a password with salted PBKDF2-HMAC-SHA256."""
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a password against a stored salt$hex PBKDF2 hash."""
    if "$" not in stored_hash:
        return False
    salt, hex_digest = stored_hash.split("$", 1)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000)
    return hmac.compare_digest(dk.hex(), hex_digest)


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(segment: str) -> bytes:
    padding = "=" * (-len(segment) % 4)
    return base64.urlsafe_b64decode(segment + padding)


def create_access_token(user: User) -> str:
    """Create a signed HS256 JWT token for an authenticated user."""
    settings = get_settings()
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": str(user.id),
        "email": user.email,
        "role": user.role,
        "name": user.full_name,
        "iat": now,
        "exp": now + settings.jwt_exp_hours * 3600,
    }
    h_enc = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    p_enc = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{h_enc}.{p_enc}".encode("ascii")
    sig = hmac.new(settings.jwt_secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{h_enc}.{p_enc}.{_b64url_encode(sig)}"


def decode_access_token(token: str) -> dict | None:
    """Verify HS256 JWT signature and expiry; return claims dict or None."""
    settings = get_settings()
    parts = token.split(".")
    if len(parts) != 3:
        return None
    h_enc, p_enc, s_enc = parts
    signing_input = f"{h_enc}.{p_enc}".encode("ascii")
    expected_sig = hmac.new(settings.jwt_secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
    try:
        provided_sig = _b64url_decode(s_enc)
        if not hmac.compare_digest(expected_sig, provided_sig):
            return None
        payload = json.loads(_b64url_decode(p_enc).decode("utf-8"))
    except Exception:
        return None
    if payload.get("exp", 0) < int(time.time()):
        return None
    return payload


def ensure_demo_user(db: Session) -> User:
    """Ensure the seeded presentation supervisor account exists in Neon PostgreSQL."""
    existing = db.scalar(select(User).where(User.email == DEMO_SUPERVISOR_EMAIL))
    if existing is not None:
        return existing
    demo = User(
        full_name="Shuja Shamim (Plant Supervisor)",
        email=DEMO_SUPERVISOR_EMAIL,
        role="supervisor",
        plant_name="Lahore Textile Mill · Plant 01",
        password_hash=hash_password(DEMO_SUPERVISOR_PASS),
    )
    db.add(demo)
    db.commit()
    db.refresh(demo)
    return demo
