# scope · step 8

In a market case whose lead option is not VPBank, the closest VPBank option compared with the lead and what would make it the better choice (break-even rate, cover, speed), or the conditions that block it. VPBank cases see only VPBank products already (step 4). From the VPBank lines of `evaluate` and `whatMakesBetter` in [engine_body.js](../../../../../ref/prototype/engine_body.js). [ASM §5.1](../../../../../docs/0.%20ASSIGNMENT.md:81), [§6.3](../../../../../docs/0.%20ASSIGNMENT.md:118)

| In | Out |
| --- | --- |
| `scope(c, evals, ranked, top)` | `VpbOption` = contract `Scope`: `{ status: 'eligible', e, lead, better }`, `{ status: 'blocked', e, lead, blockers }` or `null` |

Run: `pnpm atom scope --case SME0009` (eligible), `--case SME0004` (blocked).
