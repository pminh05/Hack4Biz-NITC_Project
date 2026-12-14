# eligibility · step 4

The ten binding conditions of Appendix A, applied verbatim to every product; one failure excludes it and no score offsets it. From `appA` of [engine_body.js](../../../../../ref/prototype/engine_body.js). [ASM §AppA](../../../../../docs/0.%20ASSIGNMENT.md:199), [§5.2](../../../../../docs/0.%20ASSIGNMENT.md:89)

| In | Out |
| --- | --- |
| `eligibility(c, products)`, `appA(c, p)` | contract `Eligibility`: `{ id, eligible, fails: [{ code, text }] }` per product |

Every failing condition is listed, not only the first: scope and segment [§AppA-1](../../../../../docs/0.%20ASSIGNMENT.md:205), CIC and overdue debt [§AppA-2](../../../../../docs/0.%20ASSIGNMENT.md:206), time in operation [§AppA-3](../../../../../docs/0.%20ASSIGNMENT.md:207), revenue [§AppA-4](../../../../../docs/0.%20ASSIGNMENT.md:208), industry [§AppA-5](../../../../../docs/0.%20ASSIGNMENT.md:209), e-invoice and main bank [§AppA-6](../../../../../docs/0.%20ASSIGNMENT.md:210), supply-chain programme [§AppA-7](../../../../../docs/0.%20ASSIGNMENT.md:211), collateral [§AppA-8](../../../../../docs/0.%20ASSIGNMENT.md:212), funding source and pending marketplace revenue [§AppA-9](../../../../../docs/0.%20ASSIGNMENT.md:213), unsecured revolving [§AppA-10](../../../../../docs/0.%20ASSIGNMENT.md:214). Excluded products stay visible with these codes.

`SCOPE_FAILS` holds the two scope sentences and `outOfScope(e)` is the one test of "outside the advisory scope", used by rank, scope and the run trace lines [ASM §5.1](../../../../../docs/0.%20ASSIGNMENT.md:81).

Run: `pnpm atom eligibility --case SME0009`. Test: 684/684 `phu_hop` of [practice_t1_eligibility.csv](../../../../../H4B%20S1_Round%202_Topic%201_dataset/ai-working-capital-financing/practice_set/practice_t1_eligibility.csv), a reason on every exclusion.
