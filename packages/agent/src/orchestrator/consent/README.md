# consent · step 1

The owner agrees to the CIC lookup and to the use of accounts and invoices; the time and the three scopes are stored and audited. [ASM §6.4-P3](../../../../../docs/0.%20ASSIGNMENT.md:128) [ASM §6.2](../../../../../docs/0.%20ASSIGNMENT.md:109)

- `consent(ctx, caseId, { cic, acct, inv }, who)`: all three must be true (`INVALID_INPUT`), owner only (`FORBIDDEN_ROLE`), once (`INVALID_STATE`), the case must exist (`NOT_FOUND`).
- The answer adds `shownAt`: the consent time on the demo clock (assessment date, real time of day), ready to show; `consentAt` stays the real time.
- `requireConsent(ctx, caseId)`: every data read calls it first and throws `CONSENT_REQUIRED` (403).
- A demo reset drops the case state; the case then needs consent again.

Run: `pnpm atom consent --case SME0009`.
