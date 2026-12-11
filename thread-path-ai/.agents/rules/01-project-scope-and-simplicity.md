# Rule 01: Project Scope & Simplicity

You are building **ThreadPath AI** — an Enterprise AI Lab project: *Intelligent Textile Production Routing & Recovery System*.

## Core Stack (Locked)
- **Backend**: Python 3.11+, FastAPI, Pydantic v2, HMAC-SHA256 JWT + PBKDF2 Auth
- **Search Engine**: Pure Python (`collections.deque`, `heapq`) — written from scratch
- **AI Agent Layer**: OpenAI Agents SDK (`openai-agents`) with `@function_tool` (Groq / Gemini / OpenRouter / OpenAI)
- **Database**: Neon PostgreSQL (`DATABASE_URL` via `.env`, SQLAlchemy + `psycopg`)
- **Frontend**: Next.js (App Router, TypeScript, Tailwind CSS) — Enterprise Landing Page, Auth (`/login`, `/register`), Multi-View Operations Console (`/dashboard`)

## Engineering Principles
1. **Enterprise polish without fragile bloat**: Keep authentication, routing, and UI state clean, fast, and reliable for live presentation.
2. **Every feature must serve the demo & evaluation metrics**:
   - Total route cost and production time
   - Nodes expanded, expansion playback, and runtime per algorithm (BFS, DFS, UCS, A*)
   - Mid-order recovery time after breakdown & delay avoided
   - Accurate tool calls and clear supervisor explanations from the 3 AI agents
3. **No secrets in code**: Never hardcode `OPENAI_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY`, `JWT_SECRET`, or `DATABASE_URL` in committed source; read from `.env`.
4. **Stay aligned with docs**: Check `docs/PRD.md`, `docs/DMD.md`, and `docs/tasks/` before writing code.
