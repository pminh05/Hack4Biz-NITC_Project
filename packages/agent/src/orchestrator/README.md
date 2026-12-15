# orchestrator · the agent seen from outside (P05)

Runs the 10 steps in order, writes one trace line per step, snapshots every run and keeps it all in Postgres: Supabase when `DATABASE_URL` is set (the cloud, shared by every instance), else PGlite in the process (folder `APP_DB_PATH`, default `data/pglite`). Every call is async. [ASM §6.2](../../../../docs/0.%20ASSIGNMENT.md:109) [ASM §6.4](../../../../docs/0.%20ASSIGNMENT.md:122) [ASM §8-D5](../../../../docs/0.%20ASSIGNMENT.md:153)

| Block | Does |
| --- | --- |
| [store](store/README.md) | Tables of the Contract, append-only and freeze triggers, transactions |
| [consent](consent/README.md) | Step 1: no data read before it |
| [run](run/README.md) | Steps 2–9 on the engine of `src/steps`, LLM after step 3 and step 9, async with a status |
| [review](review/README.md) | Step 10: pending → approved, or returned with a reason → rerun → pending; RM note as an edit |
| [flag](flag/README.md) | Accountant notes, classified in the background, never blocking |
| [params](params/README.md) | Read and write with history, 422 out of range, impact on the 7 sample cases |
| [selftest](selftest/README.md) | The 13 tests of Ops › Tests plus the practice-set tiles |
| [view](view/README.md) | `caseView(caseId, role)`, health, dossier, trace, queue, ask; customer wording (`customer.ts`) |
| [clock.ts](clock.ts) | `demoTime(iso, evalDate)`: a shown time takes the dataset's assessment date (03/12/2026) and the real time of day; consent, audit lines and RM note edits carry it as `shownAt` [ASM §Crit-DOC](../../../../docs/0.%20ASSIGNMENT.md:191) |

`await createOrchestrator(options)` in [index.ts](index.ts) wires them and returns one object (with `reset(caseId?)` for the demo bar: without a case, every case starts over and the params go back to their defaults); P07 maps each method to one endpoint of `@biz/contracts` `ENDPOINTS` and each `OrchestratorError` to `ERROR_STATUS[code]` ([errors.ts](errors.ts)).

Five protections in code, not only on screen:

- P1 the owner and accountant get `AWAITING_RM` for the dossier until the RM approves; before that `GET /cases` gives them no advice type, need or finished run id, and steps 4–9 of a run read "Đã xong" only. A run starts from `consented` or `returned` only; a review names the run it read. An approved run is frozen by a trigger [ASM §6.4-P1](../../../../docs/0.%20ASSIGNMENT.md:126).
- P2 step lines, RM notes and LLM text pass the banned-phrase check of `@biz/contracts`; what the owner and accountant read goes through `forCustomer` (no record ids, `§`, week codes, "giải ngân") [ASM §6.4-P2](../../../../docs/0.%20ASSIGNMENT.md:127).
- P3 every case read checks consent first; before it `caseView` reads nothing [ASM §6.4-P3](../../../../docs/0.%20ASSIGNMENT.md:128).
- P4 audit lines, LLM logs and stored free text (flags, RM notes, return reasons) are masked (`KH-01`, `NCC-01`) [ASM §6.4-P4](../../../../docs/0.%20ASSIGNMENT.md:129).
- P5 the run stores the engine output whole, with its `traced` maps [ASM §6.4-P5](../../../../docs/0.%20ASSIGNMENT.md:130).
- Each call reads one case only: `loadCase(caseId)`, a run read with another caseId is `NOT_FOUND` [ASM §Crit-Penalty](../../../../docs/0.%20ASSIGNMENT.md:193).

Settings: `DATABASE_URL` (+ `DATABASE_PASSWORD`, `DATABASE_POOLER_HOST` with a Supabase project URL), `APP_DB_PATH`, `APP_STORE=pglite` (stay local), `RUN_STEP_DELAY_MS` (demo pacing, 0 by default), `RUN_STALE_MS`, `LLM_MODE`, `LLM_BUDGET_USD`. Tests: in-memory PGlite, LLM mock, a fetch that throws ([test-support.ts](test-support.ts)).

Serverless (Vercel), several instances on one database:

- `startRun` answers at once; the run goes on in the background, kept alive by `options.defer` (`waitUntil`).
- Case transitions are compare-and-set (`moveCase`): two instances cannot both start a run or both review one.
- Recovery on a shared store fails only a run whose last step is older than `RUN_STALE_MS` (5 min), at start and once a minute; on PGlite (one process) every `running` run at open is from a stopped process.
- `LLM_BUDGET_USD` is one cap for every run of every instance: before each LLM job the spend is read back from `llm_calls` (`budget.sync`). Calls in flight on other instances are not seen, so under heavy concurrency the cap can be passed by about one call per instance.

```sh
LLM_MODE=mock pnpm atom run --case SME1136      # the 10-step trace
LLM_MODE=mock pnpm atom selftest --case SME0009 # 13/13
```
