// P12 finding 8: every shown time sits on the dataset's assessment date, with the real time of day.
import { afterEach, describe, expect, it } from 'vitest';
import { demoTime } from './clock.ts';
import { ALL_SCOPES, testOrch, type TestOrch } from './test-support.ts';

let o!: TestOrch;
afterEach(async () => o?.dispose());

describe('demo clock [ASM §Crit-DOC]', () => {
  it('takes the date from evalDate and the time of day from the real clock (Vietnam time)', () => {
    expect(demoTime('2026-12-15T19:55:00Z', '2026-12-03')).toBe('02:55 03/12/2026');
    expect(demoTime('2027-01-09T03:07:00Z', '2026-12-03')).toBe('10:07 03/12/2026');
  });

  it('consent, step 1 and step 10 show the assessment date; stored times stay real', async () => {
    o = testOrch();
    const id = 'SME0009';
    const c = o.consent(id, ALL_SCOPES, 'owner');
    expect(c.shownAt).toMatch(/^\d{2}:\d{2} 03\/12\/2026$/);
    expect(Math.abs(Date.parse(c.consentAt) - Date.now())).toBeLessThan(60_000); // stored as it happened
    const { runId } = o.startRun(id, {}, 'accountant');
    await o.idle();
    o.review(id, { action: 'approve' }, 'rm');
    const steps = o.runView(runId).steps;
    expect(steps[0]!.outputSummary).toContain(`Đồng ý lúc ${c.shownAt}`);
    expect(steps[9]!.outputSummary).toMatch(/duyệt lời tư vấn lúc \d{2}:\d{2} 03\/12\/2026$/);
  });
});
