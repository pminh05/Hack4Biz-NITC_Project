# rank · step 6

Orders the eligible products: on time above late, then score, then lower cost, then faster disbursement. Products outside the advisory scope are dropped; the others are split into eligible and excluded, eligible into feasible and not. From `rank` and the ranking lines of `evaluate` in [engine_body.js](../../../../../ref/prototype/engine_body.js). [ASM §6.2-Evaluate](../../../../../docs/0.%20ASSIGNMENT.md:115), [§5.1](../../../../../docs/0.%20ASSIGNMENT.md:81)

| In | Out |
| --- | --- |
| `rank(evals)`; `byRank`, `sortByRank` | `Ranked` = contract `Ranking`: `{ eligible, excluded, feasible, notFeasible }` |

VPBank products are ranked on the same criteria as the others.

Run: `pnpm atom rank --case SME0009`.
