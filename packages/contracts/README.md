# @biz/contracts

Zod schemas, and the types inferred from them, for everything that crosses a block boundary: dataset rows, outputs of agent steps 2–9, parameters, LLM calls, run traces, API bodies and errors. No logic and no I/O, so the web app can import it too.

| File | Holds | Trace |
| --- | --- | --- |
| `number.ts` | `TracedNumber` `{ value, display, source: { table, column, rows }, formula }`, `TracedItem` | [ASM §6.4-P5](../../docs/0.%20ASSIGNMENT.md:130) |
| `case.ts` | `CaseRow` (the 38 columns of [all_cases.json](../../ref/prototype/all_cases.json)), one row schema per per-case table, `CaseData`, `CaseSummary` | [ASM §Crit-Penalty](../../docs/0.%20ASSIGNMENT.md:193), [§6.4-P4](../../docs/0.%20ASSIGNMENT.md:129) |
| `role.ts`, `status.ts` | `Role`: owner, accountant, rm, ops. `CaseStatus`: none … approved, returned | [ASM §6.4-P1](../../docs/0.%20ASSIGNMENT.md:126), [§6.4-P3](../../docs/0.%20ASSIGNMENT.md:128) |
| `params.ts` | `Params` (keys of the engine `DEFAULTS`), `ParamsPatch`, `PARAM_RANGES` | [ASM §5.3](../../docs/0.%20ASSIGNMENT.md:93) |
| `steps.ts` | `Forecast`, `Analysis`, `Eligibility`, `Feasibility`, `Ranking`, `Gate`, `Scope`, `Recommendation`, `RecoType`, and `Evaluation` (the whole result) | [ASM §6.2](../../docs/0.%20ASSIGNMENT.md:109), [§AppA](../../docs/0.%20ASSIGNMENT.md:199) |
| `llm.ts` | `LlmJob`, `LlmCall`, `GuardVerdict`, and the JSON output of each of the 4 jobs | [ASM §6.4-P2](../../docs/0.%20ASSIGNMENT.md:127), [§6.4-P4](../../docs/0.%20ASSIGNMENT.md:129) |
| `trace.ts` | `StepName` (the 10 steps in order), `StepTrace`, `RunTrace` | [ASM §6.4-P5](../../docs/0.%20ASSIGNMENT.md:130) |
| `api.ts` | Body and response of the 13 endpoints of the [Contract](../../ref/prototype/canvas/Contract.dc.html) plus `GET /cases`, `GET /runs/{runId}/trace`, `POST /demo/reset`; `ENDPOINTS` (method, path, roles); `ApiError`, `ERROR_STATUS` | [ASM §6.4-P2](../../docs/0.%20ASSIGNMENT.md:127), [§Crit-Penalty](../../docs/0.%20ASSIGNMENT.md:193) |
| `wording.ts` | `BANNED_PHRASES`, `findBanned(text)` (case, diacritics, punctuation and spacing folded; a digit run reads as `#`), `findCodes(text)` (SME ids, week codes `T4`, `§`, record ids `AR-`/`AP-`/`DH-`/`TX-`), `fold`. The one list for the server guard, the self-test and the web copy tests; it lets "Duyệt lời tư vấn" and "chưa phải quyết định cấp tín dụng" through. `plainText(text, weeks)`: an engine sentence in customer words (`DH-SME1136-01` → "số 01", `T21` → "tuần 22/04", `§…` dropped, "giải ngân" → "tiền về"); the server cleans what the owner reads with it and the RM's "Khách sẽ thấy" calls it too, so both read the same words (P12 finding 10) | [ASM §6.4-P2](../../docs/0.%20ASSIGNMENT.md:127) |
| `atom.ts` | `AtomInput`, `Atom`: what `pnpm atom` hands to a block | |

Choices other blocks rely on:

- Rows keep the dataset column names and its TEXT values (strings), as the prototype engine reads them.
- Step outputs keep the key names of `evaluate` in [engine_body.js](../../ref/prototype/engine_body.js). They were written from its real output and are checked against it in [engine-shape.test.ts](../data/src/engine-shape.test.ts).
- `Infinity` (no limit: an unsecured product needs no funding source) parses to `null`, the same value it has after a JSON round trip.
- Defaults are not here: they live in `packages/agent/params.ts`. Merge a `ParamsPatch` onto them, then parse `Params`.
- Besides the 5 Contract error codes there are `NOT_FOUND` 404, `FORBIDDEN_ROLE` 403, `INVALID_INPUT` 422 and `INTERNAL` 500 (a server fault, in the same error shape).
- Optional fields added by the P12 review, so older clients keep working: `run` takes `?caseId=` (required from owner and accountant), `ReviewBody.runId` (the run the RM read; a stale one is `INVALID_STATE`), `ParamsResponse.defaults`, `RunTrace.budgetUsd` and `spentUsd` (the cap and the spend of every run), `ConsentResponse.shownAt` (the consent time on the demo clock), and three traced figures the customer screens used to work out themselves (P12 finding 27): `HealthResponse.bufferDays` (days of operating cost the buffer covers), `DossierResponse.cheaperBy` (how much less the lead option costs than the next feasible one) and `DossierResponse.nonLoanTotal` (the non-loan options with an amount, added up), each `null` when it does not apply [ASM §6.4-P5](../../docs/0.%20ASSIGNMENT.md:130).
- `DossierResponse.repayment` (optional, `null` when no loan is advised): the yearly repayment plan, one schedule per term and method (`equal`, `annuity`, `agreed`) with the cash of each year [ASM §2-Q3](../../docs/0.%20ASSIGNMENT.md:42) [ASM §AppC-N3](../../docs/0.%20ASSIGNMENT.md:269).

Test on its own: `pnpm vitest run --project @biz/contracts`.
