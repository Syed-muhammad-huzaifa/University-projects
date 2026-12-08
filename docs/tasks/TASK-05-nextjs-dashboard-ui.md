# TASK-05: Next.js Interactive Dashboard & Breakdown Simulator

- **Phase:** Phase 4 — Dashboard & Integration
- **Skill:** `.agents/skills/nextjs-factory-dashboard/SKILL.md`
- **Goal:** Scaffold `frontend/` with Next.js App Router + Tailwind CSS and build the live ThreadPath AI operational dashboard.

## Deliverables
1. `frontend/` Next.js TypeScript project (`package.json`, `.env.local.example`)
2. `frontend/src/lib/api.ts` (typed REST client)
3. Dashboard components:
   - `FactoryGraphMap.tsx` (visual stage graph with clickable nodes & highlighted routes)
   - `OrderPlannerPanel.tsx` (order parameters + natural-language AI prompt + quick demo presets)
   - `AlgorithmComparisonTable.tsx` (BFS, DFS, UCS, A* side-by-side table)
   - `RecoveryAlertCard.tsx` (breakdown trigger, old vs. recovered route, delay avoided)
   - `AgentBriefPanel.tsx` (Explainer Agent report + run history)

## Acceptance Criteria
- Clicking any machine node toggles its `operational`/`down` state or triggers recovery.
- Running the *"5,000m Cotton — Loom W2 Failure"* scenario visually updates the graph from `W2` to `W4`/`W1` and displays the supervisor brief.
- Responsive, clean industrial UI with zero console errors.

## Verification
- Run `npm run build` and `npm run lint` in `frontend/` and verify in browser.
