// A run seen from outside: its ten steps while it works, and the agent trace for Ops.
// `?caseId=` scopes the read: a run of another case is NOT_FOUND [ASM §Crit-Penalty]; owner and accountant must send it.
import { CaseScope, route } from '../route.ts';

export const runRoutes = [
  // [ASM §6.2] ten steps, the current one, the status; steps 4–9 without content for the SME side before approval [ASM §6.4-P1]
  route('run', ['CONSENT_REQUIRED', 'NOT_FOUND'], (o, { params, query, role }) => o.runView(params.runId, query.caseId, role)),
  // [ASM §8-D5] steps and LLM calls (masked) for Ops › Log
  route('trace', ['CONSENT_REQUIRED', 'NOT_FOUND'], (o, { params, query, role }) => o.runTrace(params.runId, query.caseId, role), CaseScope),
];
