# Steps 2–9 · engine

The prototype engine [engine_body.js](../../../../ref/prototype/engine_body.js) ported to TypeScript, one block per step. Code computes every figure; the LLM only explains them [ASM §6.2](../../../../docs/0.%20ASSIGNMENT.md:109), [§Crit-SD](../../../../docs/0.%20ASSIGNMENT.md:189). Pure functions, no I/O, one case's data per call [ASM §Crit-Penalty](../../../../docs/0.%20ASSIGNMENT.md:193).

| Step | Block | Main function | Needs |
| --- | --- | --- | --- |
| 2 | [analyze](analyze/README.md) | `analyze(data, cf)` | forecast (the causes use the shortage window) |
| 3 | [forecast](forecast/README.md) | `forecast(c, weekly, P)` | |
| 4 | [eligibility](eligibility/README.md) | `eligibility(c, products)` | |
| 5 | [feasibility](feasibility/README.md) | `feasibility(data, cf, ctx, elig, P)` | 3, 2, 4 |
| 6 | [rank](rank/README.md) | `rank(evals)` | 5 |
| 7 | [gate](gate/README.md) | `gate(cf, an, P)`, `decide(cf, gate, feasible, P)` | 3, 2, 6 |
| 8 | [scope](scope/README.md) | `scope(c, evals, ranked, top)` | 5, 6, 7 |
| 9 | [recommend](recommend/README.md) | `recommend(data, cf, an, ctx, ranked, decision)` | all |

- `evaluate(data, patch?)` in `evaluate.ts` runs steps 2–9 and returns the keys of the prototype's `evaluate` (the `Evaluation` of `@biz/contracts`).
- Each block's `xCase(data, P)` (`forecastCase` … `recommendCase`) runs the steps up to it, so its `atom` runs on its own.
- Parameters: `resolveParams(patch)` and `DEFAULTS` in [params.ts](../../params.ts) [ASM §5.3](../../../../docs/0.%20ASSIGNMENT.md:93).
- `format.ts`: `vnd`, `short`, `dmy`, `dm`, `pct`. `values.ts`: `num`, `toN`, `toD`, `day`, `ownRows`.
- Traced figures [ASM §6.4-P5](../../../../docs/0.%20ASSIGNMENT.md:130): `cf.traced`, `an.traced` and `e.traced` on every product hold `TracedNumber`s (`traced.ts`). They are the only keys the prototype does not have.

Checks (`pnpm vitest run --project @biz/agent`):

- `evaluate.test.ts`: strictly deep-equal to the prototype on all 1350 cases, and on every 5th case under 3 other parameter sets; amounts within need, cap and source; every `TracedNumber` parses.
- `forecast`: 50/50 [practice_t1_cashflow.csv](../../../../H4B%20S1_Round%202_Topic%201_dataset/ai-working-capital-financing/practice_set/practice_t1_cashflow.csv). `eligibility`: 684/684 [practice_t1_eligibility.csv](../../../../H4B%20S1_Round%202_Topic%201_dataset/ai-working-capital-financing/practice_set/practice_t1_eligibility.csv).
- `recommend`: the 8 sample outcomes of [P03](../../../../docs/plans/P03-engine.md).
