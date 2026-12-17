# attention · "Mức cần chú ý" of the RM

`attention({ c, cf, P, docs?, run? })` gives one case a level, `call` ("Cần gọi ngay"), `watch` ("Theo dõi") or `ok` ("Ổn"), and the named reasons behind it. The level is the most serious reason that holds, never a weighted sum, so each one traces to a row [ASM §6.4-P5](../../../../docs/0.%20ASSIGNMENT.md:130). It is the bank flagging a coming need from what it already sees [ASM §AppC-N1](../../../../docs/0.%20ASSIGNMENT.md:267) and an early warning [§AppC-N9](../../../../docs/0.%20ASSIGNMENT.md:275). It is not a credit rating and never reaches the customer [§AppC-N12](../../../../docs/0.%20ASSIGNMENT.md:278).

| Reason | Level | When | Read |
| --- | --- | --- | --- |
| `soon` | call | first week below zero starts within `callDays` (7) of the assessment date | before consent |
| `overdue` | call | `no_qua_han = 1` | after a full run |
| `cic` | call | CIC group 2 or worse | after a full run |
| `loss` | call | gross margin below operating cost per revenue, or a loss order | after a full run |
| `later` | watch | shortage within `watchDays` (90) | before consent |
| `late` | watch | late payers bring the shortage forward or make one appear ([late.ts](../orchestrator/view/late.ts)) | after a full run |
| `docs` | watch | a common document of `credit_file_items` is missing | after consent |
| `far` | ok | shortage after `watchDays` | before consent |
| `thin` | ok | no shortage, weeks under the buffer | before consent |

- Before consent only the cash reasons are read: the bank's own 26-week projection [ASM §6.4-P3](../../../../docs/0.%20ASSIGNMENT.md:128).
- `callDays` 7: only a file sent this week arrives in time, and 18 of the 25 products pay out in 7 days or less. 21 days was tried first: 330 of the 350 VPBank customers run short within it. Both thresholds are in Ops › Tham số.
- With the defaults the 350 VPBank customers read 80 call, 250 watch, 20 ok before consent.
- `byAttention`: the book's order. Advice waiting for the RM first, then level, earliest shortage, larger need.
- [portfolio.ts](../orchestrator/view/portfolio.ts) builds `GET /portfolio`; `health.attention` gives the RM the same level for one case.

Test: `pnpm vitest run packages/agent/src/attention`.
