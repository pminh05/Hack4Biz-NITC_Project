# selftest · Ops › Tests

The 13 tests of the prototype, run on the engine and on a scratch orchestrator (in-memory store, LLM mock), with the current params. [ASM §Crit-MVP](../../../../../docs/0.%20ASSIGNMENT.md:190) [ASM §7](../../../../../docs/0.%20ASSIGNMENT.md:132) [ASM §6.4](../../../../../docs/0.%20ASSIGNMENT.md:122)

- §7-S1…S4, SME1123, SME0119, §AppA-1, §6.3: engine output on the sample cases [ASM §7-S1](../../../../../docs/0.%20ASSIGNMENT.md:138) [ASM §AppA-1](../../../../../docs/0.%20ASSIGNMENT.md:205) [ASM §6.3](../../../../../docs/0.%20ASSIGNMENT.md:118).
- §6.4-P1: a real flow on SME0009 (running, pending, return and rerun, approve) checks the owner lock.
- §6.4-P2, P4, P5: the banned list of `@biz/contracts` on what the customer reads of every output (through `plainText`) and on LLM text, masking of audit and LLM logs, every number traced.
- §Crit-Penalty: a run read through another case and an unconsented case are refused [ASM §Crit-Penalty](../../../../../docs/0.%20ASSIGNMENT.md:193).
- Practice set: 50/50 cash flows, 684/684 Appendix A pairs, 1350/1350 B(k) (`full: false` skips the last).
- Sample-case reads here are engine checks of the sandbox, not customer reads, so they skip consent.

Run: `LLM_MODE=mock pnpm atom selftest --case SME0009`.
