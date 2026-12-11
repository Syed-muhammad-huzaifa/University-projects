# TASK-15: Real Textile MES Domain (Compatibility, Work-Order Lifecycle, Energy & OEE)

- **Phase:** Phase 8 — Authentic Product Depth
- **Skill:** `.agents/skills/graph-search-engine/SKILL.md`, `.agents/skills/fastapi-neon-backend/SKILL.md`, `.agents/skills/nextjs-factory-dashboard/SKILL.md`
- **Goal:** Replace dummy/generic order strings with real textile engineering constraints (fabric-to-machine compatibility, batch setup overhead, energy kWh, OEE %, SLA penalty economics) and a live Neon-persisted Work-Order Lifecycle (`Create -> Advance Stage -> Mid-Order Breakdown -> Recover`).

## Deliverables
1. `supported_fabrics`, `energy_kwh_per_1k`, `max_batch_meters` on `MachineNode` + compatibility filtering & energy/OEE metrics in `FactoryGraph` & `SearchResult`.
2. Extended `ProductionOrder` ORM model (`order_code`, `client_name`, `status`, `assigned_path`, `current_step_index`, `total_energy_kwh`, `estimated_cost_usd`, `estimated_time_hrs`) + seeded realistic mill orders + `/api/orders` endpoints.
3. Frontend `WorkOrdersPanel.tsx` (live customer orders, create order modal/form, stage progress bar, `Advance Stage` button, `Simulate Failure at Next Stage`) & `EconomicsCard.tsx` (kWh, OEE %, SLA penalty avoided) + incompatible node visual state on `FactoryGraphMap.tsx`.
4. Unit & integration tests in `backend/tests/test_textile_domain.py`.
