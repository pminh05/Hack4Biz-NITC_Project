# End-to-end tests (P11)

Playwright drives the real app like its three users (owner/accountant, VPBank specialist, operations) through the four assignment situations and the edge cases, then screenshots every screen at 390 and 1440 next to the canvas renders. [ASM §7-S1](../../docs/0.%20ASSIGNMENT.md:138), [ASM §Crit-MVP](../../docs/0.%20ASSIGNMENT.md:190)

**Run.** Once: `npx playwright install chromium`. Then `pnpm e2e` (all, about 5 min) or `pnpm e2e s1` (one file). The config starts its own servers and stops them at the end: API on 8827 (`LLM_MODE=mock`, `RUN_STEP_DELAY_MS=50`, a temp `APP_DB_PATH`), web on 5213 (proxied to 8827), and a second API on 8828 whose LLM points to a closed local port (8829), for the fallback test. One worker; each test resets demo state through `POST /api/v1/demo/reset`.

| Situation | Case | File | Checks |
|---|---|---|---|
| [ASM §7-S1](../../docs/0.%20ASSIGNMENT.md:138) | SME0009 | [s1-sme0009.spec.ts](s1-sme0009.spec.ts) | consent → check → analyzing → shortfall on Home; no advice before RM approval (423); RM approves; owner sees P-MB-WC 5,31 tỷ, the deadline, the VPBank comparison; documents tick; Ask cites numbers |
| [ASM §7-S2](../../docs/0.%20ASSIGNMENT.md:139) | SME1091 | [s2-sme1091.spec.ts](s2-sme1091.spec.ts) | VPBank-only ranking; Bao thanh toán VPBank 4,04 tỷ (4.035.000.000); non-loan options; no market bank on screen |
| [ASM §7-S3](../../docs/0.%20ASSIGNMENT.md:140) | SME0007 | [s3-sme0007.spec.ts](s3-sme0007.spec.ts) | no large-payment date; "Chưa nên vay lúc này"; step-by-step plan without a loan |
| [ASM §7-S4](../../docs/0.%20ASSIGNMENT.md:141) | SME1136 | [s4-sme1136.spec.ts](s4-sme1136.spec.ts) | P-VPB-PO 3,89 tỷ repaid by order DH-SME1136-01; submit date 15/12/2026 → partial P-VPB-REV 2 tỷ, 1,89 tỷ left |

| Edge case | Case | File | Trace |
|---|---|---|---|
| loss-making order, no-borrow gate | SME1123 | [edge-advice.spec.ts](edge-advice.spec.ts) | [ASM §2-Q4](../../docs/0.%20ASSIGNMENT.md:43) |
| no shortfall, weeks below the buffer | SME0119 | edge-advice | [ASM §Crit-MVP](../../docs/0.%20ASSIGNMENT.md:190) |
| no published rate (VPBank Grow, rate interpolated from CIC) | SME1221 | edge-advice | [ASM §6.3](../../docs/0.%20ASSIGNMENT.md:118) |
| household business: enterprise products excluded | SME1301 | edge-advice | [ASM §AppA-1](../../docs/0.%20ASSIGNMENT.md:205) |
| e-commerce revenue pending: unsecured excluded, P-VPB-ECOM | SME1196 | edge-advice | [ASM §AppA-9](../../docs/0.%20ASSIGNMENT.md:213) |
| RM returns (reason required), rerun, back to pending | SME0009 | [edge-guards.spec.ts](edge-guards.spec.ts) | [ASM §6.4-P1](../../docs/0.%20ASSIGNMENT.md:126) |
| advice asked before approval: 423 and the wait screen | SME1091 | edge-guards | [ASM §6.4-P1](../../docs/0.%20ASSIGNMENT.md:126) |
| data isolation between cases and roles | SME0009, SME1136 | edge-guards | [ASM §Crit-Penalty](../../docs/0.%20ASSIGNMENT.md:193) |
| LLM down: code-written sentences take over | SME0009 | edge-guards | [ASM §Crit-SD](../../docs/0.%20ASSIGNMENT.md:189) |

Every customer screen visited is scanned ([helpers.ts](helpers.ts) `scanCustomer`): the disclaimer is shown; no case id, no `T`+digit week code, no `§`, no "phê duyệt", "được vay", "giải ngân". [ASM §6.4-P4](../../docs/0.%20ASSIGNMENT.md:129)

**Screens.** [screens.spec.ts](screens.spec.ts) writes `screens/app/` (17 canvas screens plus the agent trace, `-390` and `-1440`), `screens/ref/` (the `ref/prototype/screens/` renders), `screens/compare/` (side by side) and `screens/compare.html`. The folder is gitignored.
