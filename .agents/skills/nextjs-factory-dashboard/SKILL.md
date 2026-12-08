---
name: nextjs-factory-dashboard
description: >-
  Use this skill when building or updating the Next.js App Router dashboard,
  interactive textile factory graph visualization, breakdown simulator, or
  algorithm comparison views in ThreadPath AI.
---

# Next.js Factory Dashboard Skill

## Purpose
Build a clean, intuitive operational dashboard for ThreadPath AI where supervisors and evaluators can plan orders, watch live machine breakdowns trigger A* recovery, compare BFS/DFS/UCS/A*, and read AI agent explanations.

## Procedure
1. **Centralize API Client (`frontend/src/lib/api.ts`)**:
   - Define TypeScript interfaces matching FastAPI Pydantic schemas (`Machine`, `Transfer`, `SearchResult`, `ComparisonResponse`, `RecoveryResponse`, `AgentBrief`).
   - Point base URL to `process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"`.
2. **Build Core Dashboard Components (`frontend/src/components/`)**:
   - `FactoryGraphMap.tsx`: Stage-column SVG/HTML graph (`Spinning -> Weaving -> Dyeing -> Finishing -> Packing`) with clickable machine nodes to toggle `operational`/`down`, color-coded status (green/red/amber), and animated/highlighted active vs. failed route edges.
   - `OrderPlannerPanel.tsx`: Order parameters (`quantity_meters`, `deadline_hours`, `mode`) + natural language AI request box + quick preset (*"5,000m Cotton — Loom W2 Failure Demo"*).
   - `AlgorithmComparisonTable.tsx`: Compares BFS, DFS, UCS, A* on path, total time (hrs), total cost (\$), nodes expanded, runtime (ms), and optimality.
   - `RecoveryAlertCard.tsx`: Shows failed machine, old vs. new route, time/cost delta, recovery latency (ms), and delay avoided vs. manual rerouting.
   - `AgentBriefPanel.tsx`: Displays the Explainer Agent's supervisor report and tool-call summary.
3. **Verify**:
   - Run `npm run build` and `npm run lint` to confirm zero TypeScript or Next.js build errors.
   - Visually verify the full Planner -> Breakdown (`W2` down) -> Recovery (`W4` selected) flow in the browser.
