// SME side of one case: consent, the accountant's checks and run, health, dossier, Ask Bizziz.
// Each route reads only the case in its path [ASM §Crit-Penalty]; the orchestrator checks consent first.
import { route } from '../route.ts';

export const caseRoutes = [
  // GET /cases: RM queue and the demo's case list (dataset facts, no names) [ASM §6.4-P4]; the SME side gets no
  // advice type, need or finished run id before approval [ASM §6.4-P1]
  route('cases', [], (o, { role }) => o.queue(role)),
  // GET /portfolio: the RM's book, every VPBank customer by "Mức cần chú ý"; before consent only the bank's own
  // projection is read [ASM §AppC-N1] [ASM §6.4-P3]
  route('portfolio', [], (o, { role }) => o.portfolio(role)),
  // [ASM §6.4-P3] step 1, the owner agrees to the CIC lookup and data use
  route('consent', ['NOT_FOUND', 'INVALID_STATE'], (o, { params, body, role }) => o.consent(params.id, body.scopes, role)),
  route('snapshot', ['CONSENT_REQUIRED', 'NOT_FOUND'], (o, { params, role }) => o.snapshot(params.id, role)),
  // Accountant flag: kept verbatim, classified in the background, never blocks [ASM §6.4-P1]
  route('flag', ['CONSENT_REQUIRED', 'NOT_FOUND'], (o, { params, body, role }) => o.flag(params.id, body.text, role)),
  // Starts steps 2–9 and answers at once; poll GET /runs/{runId} [ASM §6.2]
  route('startRun', ['CONSENT_REQUIRED', 'INVALID_STATE', 'NOT_FOUND'], (o, { params, body, role }) => o.startRun(params.id, body, role)),
  // [ASM §6.2-Forecast] B(k) for 26 weeks, KPIs, causes; 404 before the first run
  route('health', ['CONSENT_REQUIRED', 'NOT_FOUND'], (o, { params, role }) => o.health(params.id, role)),
  // [ASM §6.4-P1] owner and accountant get AWAITING_RM (423) until the RM approves
  route('dossier', ['CONSENT_REQUIRED', 'AWAITING_RM', 'NOT_FOUND'], (o, { params, role }) => o.dossier(params.id, role)),
  // [ASM §2-Q3] an LLM failure still answers with the code-written sentence and fallback: true
  route('ask', ['CONSENT_REQUIRED', 'NOT_FOUND', 'LLM_UNAVAILABLE'], (o, { params, body, role }) => o.ask(params.id, body.question, role)),
];
