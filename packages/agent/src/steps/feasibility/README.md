# feasibility · step 5

Whether an eligible product works for this need: on time for the critical date, tenor long enough, fundable amount, estimated cost and score. From `evalProduct`, `sourceOf`, `cashRecovery`, `rateOf` of [engine_body.js](../../../../../ref/prototype/engine_body.js). [ASM §6.2-Evaluate](../../../../../docs/0.%20ASSIGNMENT.md:115), [§5.3](../../../../../docs/0.%20ASSIGNMENT.md:93)

| In | Out |
| --- | --- |
| `feasibility(data, cf, ctx, elig, P)`; `evalProduct(c, p, fails, cf, ctx, P)` | `TracedEval[]` = contract `ProductEval` + `traced`, one per catalogue product |

- On time: disbursement (submit or eval date + `so_ngay_giai_ngan`) no later than `ngay_chi_trong_yeu + so_ngay_co_the_tu_xoay`; else the latest submit date.
- Tenor: days from disbursement to the named repayment (receivable, order, harvest, or the week cash recovers above the buffer) [ASM §AppC-N4](../../../../../docs/0.%20ASSIGNMENT.md:270).
- Amount = min(need, product cap, source value × advance rate), down to the million; a source is funded once. Unsecured P-VPB-REV capped at `revUnsecuredCap` [ASM §AppA-10](../../../../../docs/0.%20ASSIGNMENT.md:214).
- Cost = amount × rate × days / 365 + amount × fee; rate from the existing limit, the band ceiling, or CIC interpolation.
- Not feasible: `why` says what would fix it, e.g. "kịp nếu nộp trước …" [ASM §6.2-Recommend](../../../../../docs/0.%20ASSIGNMENT.md:116).
- `traced`: `amount`, `interest`, `fee`, `cost`, `repayDate` [ASM §6.4-P5](../../../../../docs/0.%20ASSIGNMENT.md:130).

Run: `pnpm atom feasibility --case SME0009`.
