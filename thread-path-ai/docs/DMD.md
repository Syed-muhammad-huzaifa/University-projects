# Design & Modeling Document (DMD) — ThreadPath AI (v2.0)

## 1. System Architecture

```text
+------------------------------------------------------------------------+
|                Next.js Presentation Dashboard (UI)                     |
|  KPI Strip | Scenario Presets | SVG Graph + Inspector | Search Trace   |
|  Order & AI Planner | Algorithm Bar Charts | Recovery Card | Shift Rpt |
+-----------------------------------+------------------------------------+
                                    | REST JSON
                                    v
+------------------------------------------------------------------------+
|                         FastAPI Backend                                |
|                                                                        |
|  +-------------------------+   +------------------------------------+  |
|  | OpenAI Agents SDK       |   | Pure-Python Search Engine          |  |
|  | - Planner Agent         |-->| - FactoryGraph (live queues/status)|  |
|  | - Recovery Agent        |   | - BFS / DFS / UCS / A*             |  |
|  | - Explainer Agent       |   | - expansion_order + heuristic h(n) |  |
|  +-------------------------+   | - Mid-order prefix+suffix recovery |  |
|              |                 +------------------------------------+  |
|              v                                                         |
|  +------------------------------------------------------------------+  |
|  |            Neon PostgreSQL (SQLAlchemy + psycopg)                |  |
|  |  machines | transfers | production_orders | route_runs           |  |
|  +------------------------------------------------------------------+  |
+------------------------------------------------------------------------+
```

---

## 2. Extended Search Result & Mid-Order Recovery Design

### 2.1 `SearchResult` Extensions
In addition to `algorithm`, `found`, `path`, `total_time_hrs`, `total_cost_usd`, `total_weight`, `hops`, `nodes_expanded`, `execution_time_ms`, and `all_paths_count`, each run now returns:
- `expansion_order: list[str]` — ordered list of node IDs popped/visited during search, enabling step-by-step UI visualization of BFS vs DFS vs UCS vs A\*.
- `heuristic_snapshot: dict[str, float]` — (for A\*) admissible `h(n)` values per operational node so presenters can inspect heuristic guidance live.

### 2.2 Mid-Order Partial-Progress Recovery
When a breakdown occurs on `failed_machine_id` (e.g. `W2`) during an active route `P = [START, S1, W2, D2, F1, P1, END]`:
1. Locate `failed_machine_id` in `previous_path`.
2. If found at index `k > 0`, the **completed prefix** is `P[0 : k]` (e.g. `["START", "S1"]`), and **`resume_from_node`** is `P[k - 1]` (`"S1"`).
3. Mark `failed_machine_id` as `down` in Neon DB.
4. Run `astar_route(graph, start=resume_from_node, goal="END")`.
5. Combine `full_recovered_path = completed_prefix[:-1] + recovered_suffix.path` and evaluate exact end-to-end time/cost over `full_recovered_path` (avoiding wasteful re-running of already-completed stages!).
6. If `resume_from_node` yields no alternative (e.g., all downstream paths from `S1` are blocked), fall back to full recovery from `START` (allowing `S2` -> `W4`).

---

## 3. New & Updated API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `PATCH` | `/api/machines/{machine_id}` | Update machine `status` and/or `queue_wait_hrs` in Neon DB |
| `POST` | `/api/scenarios/{scenario_id}/apply` | Apply one of 4 curated textile mill demo scenarios (sets queues/statuses & runs comparison) |
| `GET` | `/api/scenarios` | List curated presentation scenarios with descriptions |
| `POST` | `/api/routes/recover` | Supports `resume_mid_order: bool = True` for partial-progress recovery |

---

## 4. Curated Textile Mill Scenarios
1. **`urgent-cotton-w2`**: `5,000m` Cotton, `42h` deadline, `balanced` mode — baseline healthy floor (routes through `W2`), ready for mid-order Loom `W2` failure demo.
2. **`eco-linen-cost`**: `8,000m` Organic Linen, `96h` deadline, `cheapest` mode — compares low-cost Eco-Batch (`D2 -> F2`) vs `BFS`'s expensive `DF1` hop shortcut.
3. **`cascading-outage`**: `5,000m` Cotton, `60h` deadline, `balanced` mode — simulates simultaneous failure of `W2` and `D3`, verifying A\* recovery via `W4 -> D1 -> F1`.
4. **`peak-congestion`**: `5,000m` Denim, `48h` deadline, `fastest` mode — raises queue wait on `S1` (`5.5h`) and `W2` (`6.0h`), proving ThreadPath AI dynamically shifts away from congested machines to `S2 -> W4 -> D1 -> F1 -> P1`.

---

## 5. OpenAI Agents SDK Multi-Provider Design (Gemini & Free Models)

- **Model Adapter (`resolve_agent_model()`):**
  - Supports **Google Gemini** (`GEMINI_API_KEY`, `https://generativelanguage.googleapis.com/v1beta/openai/`, default `gemini-2.5-flash`), **Groq** (`GROQ_API_KEY`, `https://api.groq.com/openai/v1`, default `openai/gpt-oss-120b`), **OpenRouter** (`OPENROUTER_API_KEY`, `https://openrouter.ai/api/v1`), **Custom OpenAI-Compatible** (`LLM_BASE_URL`), and **OpenAI** (`OPENAI_API_KEY`).
  - Non-OpenAI providers use `OpenAIChatCompletionsModel(model=..., openai_client=AsyncOpenAI(api_key=..., base_url=...))` and `set_tracing_disabled(True)` so `openai-agents` uses the standard Chat Completions API without OpenAI tracing export errors.
- **Tools (`@function_tool`):** `inspect_factory_status`, `compare_routing_algorithms`, `trigger_breakdown_recovery` (all using flat primitive args for broad tool-calling compatibility).

---

## 6. Enterprise Authentication & Audit Design (v3.0)

### 6.1 `users` Table (Neon PostgreSQL)
- `id` (PK, `SERIAL`)
- `full_name` (`VARCHAR(100)`)
- `email` (`VARCHAR(160)`, unique, indexed)
- `role` (`VARCHAR(32)` — `"supervisor"` | `"operator"`)
- `plant_name` (`VARCHAR(100)`, default `"Lahore Textile Mill · Plant 01"`)
- `password_hash` (`VARCHAR(256)` — salted `pbkdf2_hmac("sha256", ..., 100_000)` stored as `salt$hex`)
- `created_at` (`TIMESTAMPTZ`)

### 6.2 Auth Endpoints (`/api/auth/...`)
- `POST /api/auth/register` — create account, return JWT + user profile
- `POST /api/auth/login` — verify password, return JWT + user profile
- `POST /api/auth/demo` — idempotent demo supervisor login (`supervisor@threadpath.ai`) for one-click presentation access
- `GET /api/auth/me` — validate `Authorization: Bearer <token>` and return current user profile

### 6.3 Seeded Demo Account
- Seeded automatically by `ensure_seeded()` on startup: `supervisor@threadpath.ai` / `ThreadPath@2026` (Role: `Plant Supervisor`).

---

## 7. Real Textile MES Domain Modeling (v3.1)

### 7.1 Machine Compatibility & Energy Attributes
Each `MachineNode` carries:
- `supported_fabrics`: set of supported fabric keys (`"cotton"`, `"denim"`, `"polyester"`, `"linen"`, `"all"`).
- `energy_kwh_per_1k`: electrical + thermal energy draw per 1,000 meters.
- `max_batch_meters`: batch capacity before multi-batch changeover setup (`+0.8h`, `+$35`) applies.

### 7.2 Persisted Work-Order Lifecycle (`/api/orders`)
- `GET /api/orders` — list active & historical customer work orders from Neon DB.
- `POST /api/orders` — create a new customer work order, compute optimal A* route, and persist.
- `POST /api/orders/{order_id}/advance` — advance the order to the next machine along its assigned route.
- `POST /api/orders/{order_id}/recover` — simulate breakdown at the order's current/upcoming machine, preserve completed stages, rerun A*, and update the order in Neon DB.
