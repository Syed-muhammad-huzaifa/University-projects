# Rule 06: AI-Driven Task Workflow

All implementation work in `thread-path` follows a strict task-driven workflow defined in `docs/tasks/`.

## Workflow Steps
1. Read `docs/PRD.md` and `docs/DMD.md` to confirm domain alignment.
2. Pick the next uncompleted task file in `docs/tasks/` (starting from `TASK-01` through `TASK-06`).
3. Load and follow the relevant skill in `.agents/skills/` before writing code for that task.
4. Implement only the scope of the current task cleanly, following `.agents/rules/`.
5. Run the verification steps listed in that task file (tests, API checks, or UI build).
6. Update `docs/tasks/README.md` status once verified, then move to the next task.
