# store · app.sqlite

The 7 tables of the Contract (case state, runs, reviews, edits, flags, audit, params) plus `step_traces` and `llm_calls`, in node:sqlite. [ASM §8-D5](../../../../../docs/0.%20ASSIGNMENT.md:153) [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126)

- Append-only by trigger: `audit`, `reviews`, `edits`, `params`, `llm_calls` refuse UPDATE and DELETE.
- Frozen by trigger: a run with `approved_at` and its step lines refuse UPDATE and DELETE, so a later params change cannot touch approved advice.
- `tx(fn)`: BEGIN IMMEDIATE, all or nothing; nested calls join the outer one.
- `openStore(path)` makes the folder, WAL mode, busy timeout; `:memory:` for scratch runs.
- `audit()` writes one plain line (who, role, case, action); `auditEvents()` filters by case and time, newest first.

Run: `pnpm atom store --case SME0009` (tables and triggers of an in-memory store).
