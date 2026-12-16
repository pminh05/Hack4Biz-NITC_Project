# view · what each role sees

`caseView(ctx, caseId, role)` gathers one case for one screen. [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126) [ASM §6.4-P5](../../../../../docs/0.%20ASSIGNMENT.md:130) [ASM §Crit-Penalty](../../../../../docs/0.%20ASSIGNMENT.md:193)

| Role | health | dossier | run trace | flags | edits |
| --- | --- | --- | --- | --- | --- |
| owner, accountant | yes | only when approved | yes | yes | no |
| rm | yes | yes | yes | yes | yes |
| ops | no | no | yes | no | no |

- No route serves `caseView`: tests, atoms and the self-test read it; screens use the endpoints.
- Before consent: status `none`, everything empty, no data read.
- Owner and accountant read every string of health, dossier and ask answers through `forCustomer` ([customer.ts](customer.ts)), which runs `plainText` of `@biz/contracts` (the RM's "Khách sẽ thấy" calls the same function, P12 finding 10): record ids (`DH-SME1136-01` → "số 01", `AR-… của KH-01` → "Hóa đơn của khách KH-01"), `SME…` → "doanh nghiệp", `§…` and "(ĐỀ XUẤT)" dropped, `T14` → "tuần 04/03", "Giải ngân" → "Tiền về" (product names "Giải ngân hạn mức…" → "Dùng hạn mức…"). Identifier keys (`caseId`, `runId`, `id`, `code`, `key`, `table`, `column`) stay. The engine strings are not changed; the RM and ops read them raw [ASM §6.4-P2](../../../../../docs/0.%20ASSIGNMENT.md:127).
- `runView(runId, caseId, role)`: owner and accountant must pass `caseId` (`INVALID_INPUT` without it, `NOT_FOUND` for another case) and, before approval, read steps 4–9 as "Đã xong" / "Đang chạy" with status and ms kept. `runTrace` adds `budgetUsd` and `spentUsd` (every run).
- `health`: KPIs from the traced numbers, explanation, assumptions in plain words. `dossier`: `AWAITING_RM` (423) for the SME side until approved.
- [figures.ts](figures.ts) (P12 finding 27): three figures the customer screens used to work out themselves, now traced numbers with table, column, rows and formula [ASM §6.4-P5](../../../../../docs/0.%20ASSIGNMENT.md:130). `health.bufferDays` = buffer × 30 / monthly opex (14 days for SME0009, 87 for SME1301 where the floor applies); `dossier.cheaperBy` = cost of the next feasible option − cost of the lead one, `null` unless the next costs more; `dossier.nonLoanTotal` = the non-loan options with an amount, added up, `null` when none has one. Computed from the stored result, never in `src/steps`, so the engine output stays the one checked against the answer keys.
- `health.late`, RM only ([late.ts](late.ts)): what late customer payments would do [ASM §6.2-Forecast](../../../../../docs/0.%20ASSIGNMENT.md:114). Delay = the slowest tenth of the case's paid invoices (receipt date − `han_thanh_toan`; a paid row's `ngay_thu_du_kien` matches its bank receipt) minus their mean, rounded: 3 days for SME0009, `ASSUMPTION` that B(k) already holds the mean delay. Each week's inflow moves that many days later, spread over its 7 days, and B'(k) is run again. It reports the lowest week, how much lower than min B(k), the first negative week and the week back at the buffer. The factual deficit, the buffer and the need stay those of B(k) [§AppA-RefCash](../../../../../docs/0.%20ASSIGNMENT.md:216). Owner and accountant get `null`. Idea from Singh, Choubey & Sauer (2024), *Liquidity forecasting at corporate and subsidiary levels using machine learning*, Intell Sys Acc Fin Mgmt 31:e1565: customers often pay after the due date.
- `askBizziz`: the ask job with read-only tools; advice questions get "waiting for the RM" before approval; never blocked by the LLM.
- `queue(ctx, who)`: the sample cases and every case with a state, with status, type, need and a flag mark. Owner and accountant never get `type` and `need`, not even once approved (P12 finding 24), and get `runId` only while it is `running`.

Run: `pnpm atom caseView --case SME0009`.
