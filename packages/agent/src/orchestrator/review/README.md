# review · step 10

The VPBank RM decides; the SME side sees advice only after approval. [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126) [ASM §AppC-S6](../../../../../docs/0.%20ASSIGNMENT.md:258)

- `review(ctx, caseId, { action, reason?, runId? }, who)`: RM only, case `pending`; a `runId` that is not the run waiting for review is `INVALID_STATE` (the console sends the run it shows). `approve` freezes the run; step 10 shows the time on the demo clock. `return` needs a reason (`REASON_REQUIRED`, 422) free of banned phrases (the SME side reads it), then Bizziz reruns as a new run and the case goes back to `pending` (`autoRerun`, on by default).
- The reason and the note are stored masked with the case's `maskDict` (names as `KH-01`, `NCC-01`) [ASM §6.4-P4](../../../../../docs/0.%20ASSIGNMENT.md:129).
- `note(ctx, caseId, text, who)`: the RM's note to the customer, stored as an edit (before, after, who, when). Not after approval; banned phrases refused [ASM §6.4-P2](../../../../../docs/0.%20ASSIGNMENT.md:127).
- The RM changes no number: there is no API for it.

Run: `pnpm atom review --case SME0009`.
