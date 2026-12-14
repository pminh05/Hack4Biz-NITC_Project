# recommend · step 9

The advice: type, lead option, what stays uncovered, the non-loan plan, the document checklist and conditional advice. From the end of `evaluate`, `nonLoan`, `checklist`, `conditionalAdvice` of [engine_body.js](../../../../../ref/prototype/engine_body.js). [ASM §6.2-Recommend](../../../../../docs/0.%20ASSIGNMENT.md:116), [§2-Q5](../../../../../docs/0.%20ASSIGNMENT.md:44)

| In | Out |
| --- | --- |
| `recommend(data, cf, an, ctx, ranked, decision)` | `Reco` = contract `Recommendation`: `{ type, top, remaining, nonLoan, docs, conditional }` |

- `nonLoan` (`nonloan.ts`): collect overdue receivables, ask a customer to pay early, ask a supplier for more time, owner's capital, cut spending; each "Cần khách xác nhận" [ASM §5.1](../../../../../docs/0.%20ASSIGNMENT.md:81).
- `docs` (`checklist.ts`): the 5 common documents plus the team's per-product list ([4. DATA_MAPPING](../../../../../docs/4.%20DATA_MAPPING.md) section 9, ASSUMPTION); each says who gets it [ASM §AppC-N6](../../../../../docs/0.%20ASSIGNMENT.md:272).
- `conditional`: for `not_eligible`, "eligible for P-X if …".

Run: `pnpm atom recommend --case SME0009`. Test: the 8 sample outcomes, e.g. SME0009 `borrow` P-MB-WC 5,31 tỷ, SME1136 with `submitDate` 2026-12-15 `partial` P-VPB-REV.
