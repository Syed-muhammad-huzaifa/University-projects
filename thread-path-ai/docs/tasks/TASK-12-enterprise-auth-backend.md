# TASK-12: Enterprise Authentication & Neon Users Table

- **Phase:** Phase 7 — Enterprise Upgrade
- **Skill:** `.agents/skills/fastapi-neon-backend/SKILL.md`
- **Goal:** Add Neon PostgreSQL `users` table, PBKDF2 password hashing, JWT token generation/verification, seeded demo supervisor account, and `/api/auth/*` endpoints.

## Deliverables
1. `User` ORM model in `backend/app/db/models.py` & `ensure_seeded()` demo supervisor (`supervisor@threadpath.ai` / `ThreadPath@2026`).
2. `backend/app/services/auth_service.py` (salted PBKDF2 hashing + HMAC-SHA256 JWT tokens).
3. `backend/app/api/auth.py` (`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo`, `GET /api/auth/me`).
4. `backend/tests/test_auth.py` covering registration, login, demo login, and `/me` validation.
