# Rule 05: Next.js Enterprise UI & Dashboard Standards

## Frontend Structure (`frontend/`)
- Use **Next.js App Router** with **TypeScript** and **Tailwind CSS**.
- **Public Routes**:
  - `/` — Enterprise Landing Page (Hero, Problem/Solution, 4 Search Algorithms, 3 AI Agents, Live Scenarios preview, Team roster, CTAs to `/login` and `/dashboard`).
  - `/login` & `/register` — Clean industrial auth screens with email/password + One-Click Demo Supervisor Login.
- **Authenticated Operations Console (`/dashboard`)** with clean sidebar navigation across 4 views:
  1. **Control Room**: KPI Strip, Scenario Presets, Order & AI Control, SVG Digital Twin + Machine Inspector, Mid-Order Recovery Card.
  2. **Algorithm Lab**: BFS/DFS/UCS/A\* comparison table, visual bar charts, **Interactive Step-by-Step Search Expansion Playback**, and Admissible Heuristic `h(n)` table.
  3. **AI Command Center**: Interactive Planner / Recovery / Explainer console, tool-call trace, and Markdown Shift Report export.
  4. **Fleet & Audit Ledger**: Full machine fleet control table + filterable Neon DB run/recovery audit log with CSV export.

## Code Quality
- Centralize API calls and JWT token attachment in `frontend/src/lib/api.ts`.
- Handle loading, auth redirects, and errors gracefully.
