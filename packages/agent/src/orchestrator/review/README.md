# review · step 10

The VPBank RM decides; the SME side sees advice only after approval. [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126) [ASM §AppC-S6](../../../../../docs/0.%20ASSIGNMENT.md:258)

- `review(ctx, caseId, { action, reason?, runId? }, who)`: RM only, case `pending`. `approve` freezes the run. `return` needs a reason (`REASON_REQUIRED`, 422) free of banned phrases (the SME side reads it), then Bizziz reruns as a new run and the case goes back to `pending` (`autoRerun`, on by default).
- `note(ctx, caseId, text, who)`: the RM's note to the customer, stored as an edit (before, after, who, when). Not after approval; banned phrases refused [ASM §6.4-P2](../../../../../docs/0.%20ASSIGNMENT.md:127).
- The RM changes no number: there is no API for it.

Run: `pnpm atom review --case SME0009`.
