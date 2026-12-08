# University Projects

Repository containing university software engineering & AI systems projects.

## Projects

### 1. [thread-path-ai](./thread-path-ai) — ThreadPath AI (Enterprise Textile MES)
**Intelligent Textile Production Routing & Recovery System** — AI Lab Project.

- **Algorithms (From Scratch):** BFS, DFS, Uniform Cost Search (UCS), and A\* Search with an admissible reverse-stage lower-bound heuristic.
- **Multi-Agent Layer:** OpenAI Agents SDK (`Planner`, `Recovery`, `Explainer` agents) with deterministic Python graph tools.
- **Backend:** FastAPI + SQLAlchemy + Neon PostgreSQL + JWT Auth.
- **Frontend:** Next.js 15 App Router + Tailwind CSS + Interactive Factory Digital Twin (Desktop, Tablet & Mobile Responsive).

See [thread-path-ai/README.md](./thread-path-ai/README.md) for setup and demo instructions.

### 2. [2fa-security-system](./2fa-security-system) — InfoSecLab 2FA (Two-Factor Authentication Security System)
**Two-Factor Authentication (2FA) Security System** — Information Security Lab Project.

- **Factor 1 (Password Security):** Salted `bcrypt` hashing (cost 12) with constant-time dummy verification and persistent rate limiting.
- **Factor 2 (TOTP — RFC 6238):** 160-bit per-user Base32 secret, QR code enrollment (`qrcode`), 6-digit 30-second codes (`otpauth`), and replay protection.
- **Session Isolation:** Two-stage signed HTTP-only HS256 JWT cookies enforcing both factors before `/dashboard` access.
- **Database & Frontend:** Neon Serverless PostgreSQL (`@neondatabase/serverless`) with local SQLite fallback + Next.js 16 App Router & Tailwind CSS v4.

See [2fa-security-system/README.md](./2fa-security-system/README.md) for setup and deployment instructions.
