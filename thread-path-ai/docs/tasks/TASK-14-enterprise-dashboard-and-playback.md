# TASK-14: Multi-View Enterprise Dashboard, Search Playback & Audit Export

- **Phase:** Phase 7 — Enterprise Upgrade
- **Skill:** `.agents/skills/nextjs-factory-dashboard/SKILL.md`
- **Goal:** Move the operational console to `/dashboard` with sidebar navigation across Control Room, Algorithm Lab (with animated Search Expansion Playback & Heuristic table), AI Command Center, and Fleet & Audit Ledger (with CSV export).

## Deliverables
1. `frontend/src/app/dashboard/page.tsx` with sidebar navigation, auth guard, and operator profile header.
2. `frontend/src/components/SearchPlaybackPanel.tsx` (animated Play/Pause/Step playback of BFS vs UCS vs A\* expansion on the factory graph + heuristic `h(n)` table).
3. `frontend/src/components/FleetAndAuditView.tsx` (full machine fleet status/queue management + filterable Neon DB audit log + CSV export).
