# run · steps 2–9

Calls the engine of `src/steps` step by step, times each step and writes a plain line for its input and output. [ASM §6.2-Analyze](../../../../../docs/0.%20ASSIGNMENT.md:113) [ASM §6.2-Forecast](../../../../../docs/0.%20ASSIGNMENT.md:114) [ASM §6.2-Evaluate](../../../../../docs/0.%20ASSIGNMENT.md:115) [ASM §6.2-Recommend](../../../../../docs/0.%20ASSIGNMENT.md:116)

| Step | Engine | LLM |
| --- | --- | --- |
| 2 analyze | `caseContext`, `metrics` | |
| 3 forecast | `forecast`, `causes` (they need the shortage window) | `explainHealth` |
| 4 eligibility, 5 feasibility, 6 rank | `eligibility`, `feasibility`, `rank` | |
| 7 gate, 8 scope | `gate` + `decide`, `scope` | |
| 9 recommend | `recommend` | `draftDossier` |

- `startRun` returns `{ runId, status: 'running' }` at once; the case is `running`, then `draft`, then `pending` (step 10 waits for the RM). It starts only from `consented` or `returned`: under review (`pending`) or once `approved` it is `INVALID_STATE` (the demo starts over with reset).
- The step-1 line shows the consent time on the demo clock (`demoTime`: the run's `evalDate` with the real time of day).
- The stored result equals `evaluate(data, params)`; params and the submission date are frozen in the run [ASM §6.4-P5](../../../../../docs/0.%20ASSIGNMENT.md:130).
- An LLM failure never stops the run: code-written sentences, the error in `llm_calls`. An engine failure fails the run and gives the case its old status.
- `RUN_STEP_DELAY_MS` paces the steps for the analyzing screen. A run left `running` by a stopped process is failed on the next start; on a shared Postgres only once its last step is older than `RUN_STALE_MS` (5 min), so a cold start never fails another instance's live run ([recover.ts](recover.ts)).
- The run continues after `startRun` answers: `options.defer` (Vercel `waitUntil`) keeps the host alive until it settles.

Run: `LLM_MODE=mock pnpm atom run --case SME1136`.
