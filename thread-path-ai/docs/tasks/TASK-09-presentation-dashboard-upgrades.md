# TASK-09: Presentation-Grade Next.js Dashboard (KPIs, Inspector, Visual Charts & Trace)

- **Phase:** Phase 5 — Presentation Upgrades
- **Skill:** `.agents/skills/nextjs-factory-dashboard/SKILL.md`
- **Goal:** Upgrade the Next.js dashboard with executive KPI cards, one-click Textile Scenario Bar, interactive Machine Inspector (queue slider + status toggle), visual algorithm efficiency bars & expansion trace pills, and Supervisor Shift Report copy/download.

## Deliverables
1. `frontend/src/components/KpiStrip.tsx`
2. `frontend/src/components/ScenarioBar.tsx`
3. `frontend/src/components/MachineInspector.tsx`
4. Enhanced `AlgorithmComparisonTable.tsx` (visual efficiency bars + `expansion_order` trace viewer)
5. Enhanced `AgentBriefPanel.tsx` (Copy / Download Markdown Shift Report)
6. Updated `frontend/src/app/page.tsx` & `frontend/src/lib/api.ts`

## Verification
- `npm run build` passes cleanly with zero TypeScript/ESLint errors.
