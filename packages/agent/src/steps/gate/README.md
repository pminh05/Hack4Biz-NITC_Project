# gate · step 7

Blocks a loan advice when borrowing would not fix the problem: structural loss, no repayment source within 26 weeks, or a loss-making order. Then decides the type of advice and the lead option. From the gate lines of `evaluate` in [engine_body.js](../../../../../ref/prototype/engine_body.js). [ASM §2-Q4](../../../../../docs/0.%20ASSIGNMENT.md:43), [§7-S3](../../../../../docs/0.%20ASSIGNMENT.md:140)

| In | Out |
| --- | --- |
| `gate(cf, an, P)` | contract `Gate`: `[{ k, ev }]` |
| `decide(cf, gate, feasible, P)` | `{ type, top }` |

- No need: `none`, or `none_thin` when weeks dip under the buffer. Gate hit: `no_borrow`, eligible products still listed.
- Else the first feasible option covering `loanCover` (70%) is `borrow`, then `partialCover` (45%) is `partial`, else `not_eligible`.

Run: `pnpm atom gate --case SME0009` (gate open, `borrow`), `--case SME0007` (structural loss, `no_borrow`).
