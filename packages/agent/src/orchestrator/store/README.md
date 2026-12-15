# store · Postgres (Supabase) or PGlite

The 7 tables of the Contract (case state, runs, reviews, edits, flags, audit, params) plus `step_traces` and `llm_calls`, in Postgres SQL. [ASM §8-D5](../../../../../docs/0.%20ASSIGNMENT.md:153) [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126)

- Two drivers, one SQL ([driver.ts](driver.ts)): `postgres` (porsager) through the Supabase transaction pooler (port 6543, `prepare: false`, a small pool) when `DATABASE_URL` is set ([config.ts](config.ts): a `postgres://` URI, or the project URL plus `DATABASE_PASSWORD` and `DATABASE_POOLER_HOST`); else PGlite, Postgres in this process (folder `APP_DB_PATH`, or `:memory:` for tests and scratch runs).
- Schema in [schema.ts](schema.ts), versioned ([migrate.ts](migrate.ts)): PGlite migrates on open; on Postgres the app only checks the version and refuses to start without it (`pnpm db:check --migrate`).
- Append-only by plpgsql trigger: `audit`, `reviews`, `edits`, `params`, `llm_calls` refuse UPDATE, DELETE and TRUNCATE.
- Frozen by trigger: a run with `approved_at` and its step lines refuse UPDATE and DELETE, so a later params change cannot touch approved advice.
- Row level security on every table, no policy: the Supabase Data API (anon key) sees nothing; the app connects as the owner.
- `tx(fn)`: all or nothing on one connection; nested calls join the outer one. `moveCase` changes a case only from the expected status (compare-and-set across instances).
- `audit()` writes one plain line (who, role, case, action); `auditEvents()` filters by case and time, newest first. Times are ISO text in byte order (`COLLATE "C"`).

Run: `pnpm atom store --case SME0009` (tables and triggers of an in-memory store).
