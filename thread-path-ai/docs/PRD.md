# Product Requirements Document (PRD) — ThreadPath AI (v3.0 Enterprise Edition)

## 1. Project Overview
**Project Name:** ThreadPath AI — Enterprise Textile Production Routing & Recovery Platform  
**Course:** Artificial Intelligence Lab  
**Team Members:**
- Shuja Shamim (`CSC-25F-074`)
- Syed Muhammad Huzaifa (`CSC-25F-075`)
- Aseem Raheem (`CSC-25F-059`)
- Abdullah Qureshi (`CSC-25F-045`)

---

## 2. Problem Statement
Textile production lines break, and static plans do not adapt:
1. **Unplanned Breakdowns Mid-Order:** When a loom, dyeing vat, or finishing stenter fails mid-order, lines stall while supervisors manually coordinate reroutes.
2. **Queue Congestion & Static Spreadsheets:** Manual planning ignores live machine queue load and transfer costs.
3. **Lack of Enterprise Visibility & Auditability:** Mills need authenticated supervisor workflows, real-time digital-twin visualization, quantitative algorithm justification, and an auditable order/recovery ledger.

---

## 3. Enterprise Scope (v3.0)

### 3.1 Marketing & Presentation Landing Page (`/`)
- High-impact enterprise landing page introducing ThreadPath AI's problem/solution, 4 classical search algorithms, 3 OpenAI Agents SDK agents, 4 textile mill use cases, evaluation highlights, team roster, and direct navigation to Sign In (`/login`) and Operations Console (`/dashboard`).

### 3.2 Authentication & Role-Based Access (`/login`, `/register`, Neon `users`)
- Real JWT authentication backed by Neon PostgreSQL (`users` table with salted PBKDF2 password hashing).
- Email/password registration and login, plus a one-click **Demo Supervisor Sign-In** (`supervisor@threadpath.ai`) for seamless live presentations.
- Authenticated operator attribution on dashboard actions and sign-out support.

### 3.3 Enterprise Operations Dashboard (`/dashboard`) — 4 Focused Views
1. **Control Room (Digital Twin & Live Recovery):**
   - Executive KPI Strip (Time vs Deadline Margin, Route Cost, A\* Efficiency, Recovery Latency & Delay Avoided).
   - 4 One-Click Textile Mill Use-Case Presets (*Urgent Export Cotton*, *Eco-Batch Linen*, *Cascading Multi-Failure*, *Peak Shift Congestion*).
   - Interactive SVG Factory Floor Digital Twin with animated active path, broken path overlay, high-queue warnings, and clickable **Machine Inspector** (live queue slider + `Operational`/`Maintenance`/`Down` controls).
   - **Mid-Order Partial-Progress Recovery**: Preserves completed upstream stages (`START -> S1`) when downstream machines (`W2`) fail.
2. **Algorithm Lab & Interactive Search Playback:**
   - Side-by-side comparison of **BFS, DFS, UCS, and A\*** (from scratch) with visual bar charts for Nodes Expanded, Cost (\$), and Time (hrs).
   - **Animated Step-by-Step Search Playback (`Play / Step / Reset`)**: Visually animates node expansion order on the factory graph so presenters can demonstrate live *why* A\* expands fewer nodes than UCS/BFS.
   - Live admissible heuristic `h(n)` breakdown table.
3. **AI Command Center (OpenAI Agents SDK — Groq / Gemini / OpenAI):**
   - Interactive **Planner**, **Recovery**, and **Explainer** console showing exact `@function_tool` invocations, model badge, supervisor brief, and **Copy / Download Markdown Shift Report**.
4. **Fleet Manager & Audit Ledger:**
   - Full machine fleet status/telemetry management table (`S1-P2`) with inline queue & status controls.
   - Persisted Neon DB **Production Orders & Recovery Audit Log** with `All / Plan / Recovery` filters and **CSV Export**.

### 3.4 Real Textile Manufacturing Domain Rules (v3.1 — Authentic MES Product)
1. **Fabric-to-Machine Compatibility Matrix:**
   - **Cotton / Export Cotton:** Compatible with all spinning/weaving/dyeing/finishing units.
   - **Indigo Denim:** Requires coarse/high-strength yarn (`S2` or `S1`), Shuttleless/High-Speed/Rapier looms (excludes delicate fine-count constraints where configured), and Vat/Eco Dyeing.
   - **Polyester Blend:** Synthetic filament — incompatible with water-sensitive natural-only Sanforizing (`F2`); requires thermal heat-setting (`F1` Stenter or `DF1`).
   - **Organic Linen:** Eco-certified — incompatible with heavy chemical Vat Dyeing (`D3`); routes via `D1`/`D2` or `DF1`.
2. **Real Work-Order Lifecycle (`ProductionOrder` in Neon DB):**
   - Seeded & user-created customer orders (e.g. `ORD-1041` Export Cotton, `ORD-1042` Indigo Denim, `ORD-1043` Polyester Blend) with live stage progression (`Spinning -> Weaving -> Dyeing -> Finishing -> Packing -> Dispatched`).
   - Mid-order breakdown recovery operates directly against the active order's `current_stage_index` in Neon DB.
3. **Energy (kWh), Batch Setup & OEE Economics:**
   - Calculates real electrical/thermal energy (`kWh`), Peak vs Off-Peak tariff impact, batch setup overhead (when `quantity_meters > machine.max_batch_meters`), Plant OEE (`Availability %`), and SLA Late-Shipment Penalty Avoided (`$150/hr`).
