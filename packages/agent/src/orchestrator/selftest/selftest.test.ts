import { SelfTestResponse } from '@biz/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { codeOf, testOrch, type TestOrch } from '../test-support.ts';

let o!: TestOrch;
afterEach(async () => {
  await o?.dispose();
  o = undefined as unknown as TestOrch; // each test makes its own
});

describe('selftest [ASM §Crit-MVP] [ASM §6.4] [ASM §7]', () => {
  it('13/13 in LLM mock mode, plus 50/50, 684/684 and 1350/1350 on the practice set', async () => {
    o = await testOrch();
    const r = await o.selftest('ops');
    const failed = r.tests.filter((x) => !x.pass).map((x) => `${x.id}: ${x.detail}`);
    expect(failed).toEqual([]);
    expect(r.tests).toHaveLength(13);
    expect(new Set(r.tests.map((x) => x.id)).size).toBe(13);
    expect(SelfTestResponse.parse(r)).toEqual(r); // the contract keeps the practice tiles
    expect(r.practice.map((x) => [x.id, `${x.passed}/${x.total}`, x.pass])).toEqual([
      ['practice-cashflow', '50/50', true], ['practice-eligibility', '684/684', true], ['practice-filematch', '1350/1350', true],
    ]);
    expect(await o.store.caseIds()).toEqual([]); // the live checks run on a scratch store
  }, 60_000);

  it('follows the current params: a submission date too late breaks S4', async () => {
    o = await testOrch();
    await o.setParams({ submitDate: '2026-12-28' }, 'ops');
    const r = await o.selftest('ops', { full: false });
    expect(r.tests.find((x) => x.id === '§7-S4')?.pass).toBe(false);
    expect(r.practice).toHaveLength(2);
    expect(await codeOf(() => o.selftest('owner'))).toBe('FORBIDDEN_ROLE');
  }, 60_000);
});
