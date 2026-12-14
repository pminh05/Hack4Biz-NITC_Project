// Ops and the demo bar: ĐỀ XUẤT parameters with their impact [ASM §5.3], the audit log, the self-test
// [ASM §Crit-MVP], and a reset of one case or all. Each case is evaluated on its own data [ASM §Crit-Penalty].
import type { ParamsPatch } from '@biz/contracts';
import { route } from '../route.ts';

export const opsRoutes = [
  route('getParams', [], (o, { role }) => o.getParams(role)),
  // The raw body goes on so an unknown key is refused (422) instead of stripped; the orchestrator parses it.
  route('putParams', [], (o, { raw, role }) => o.setParams(raw as ParamsPatch, role)),
  // Append-only log, names masked [ASM §6.4-P4]
  route('audit', [], (o, { query, role }) => o.audit(query, role)),
  route('selftest', [], (o, { role }) => o.selftest(role)),
  // Runs, reviews and audit stay; 409 while a case is being analysed
  route('demoReset', ['INVALID_STATE'], (o, { body, role }) => o.reset(body.caseId, role)),
];
