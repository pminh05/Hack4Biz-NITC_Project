# view · what each role sees

`caseView(ctx, caseId, role)` gathers one case for one screen. [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126) [ASM §6.4-P5](../../../../../docs/0.%20ASSIGNMENT.md:130) [ASM §Crit-Penalty](../../../../../docs/0.%20ASSIGNMENT.md:193)

| Role | health | dossier | run trace | flags | edits |
| --- | --- | --- | --- | --- | --- |
| owner, accountant | yes | only when approved | yes | yes | no |
| rm | yes | yes | yes | yes | yes |
| ops | no | no | yes | no | no |

- Before consent: status `none`, everything empty, no data read.
- `health`: KPIs from the traced numbers, explanation, assumptions in plain words. `dossier`: `AWAITING_RM` (423) for the SME side until approved.
- `askBizziz`: the ask job with read-only tools; advice questions get "waiting for the RM" before approval; never blocked by the LLM.
- `queue`: the sample cases and every case with a state, with status, type, need and a flag mark.

Run: `pnpm atom caseView --case SME0009`.
