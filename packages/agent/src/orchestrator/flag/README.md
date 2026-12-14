# flag · accountant notes

The accountant marks a figure to check; it goes to the RM with the case and never blocks the run. [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126) [ASM §6.4-P4](../../../../../docs/0.%20ASSIGNMENT.md:129)

- `flag(ctx, caseId, text, who)`: accountant only, after consent, 1–2000 characters. Returns `{ flagId }` at once.
- The text is stored masked with the case's `maskDict` (names as `KH-01`, `NCC-01`); the RM, the audit line and `classifyFlag` read the masked text.
- `classifyFlag` runs in the background and fills `category` and `summary` (masked); the RM and accountant see the flag in `caseView`.

Run: `pnpm atom flag --case SME1136`.
