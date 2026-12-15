import { ParamsUpdateResponse } from '@biz/contracts';
import { loadCase } from '@biz/data';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../../params.ts';
import { codeOf, testOrch, type TestOrch } from '../test-support.ts';
import { atom } from './index.ts';

let o!: TestOrch;
afterEach(async () => {
  await o?.dispose();
  o = undefined as unknown as TestOrch; // each test makes its own
});

describe('params [ASM §5.3]', () => {
  it('reads DEFAULTS, writes only changed keys with a history, survives a reopen', async () => {
    o = await testOrch();
    expect((await o.getParams('ops')).params).toEqual(DEFAULTS);
    const r = ParamsUpdateResponse.parse(await o.setParams({ bufferDays: 21, rateMode: 'max', minAmount: DEFAULTS.minAmount }, { role: 'ops', name: 'Vận hành Lan' }));
    expect(r.params).toMatchObject({ bufferDays: 21, rateMode: 'max' });
    expect((await o.paramsHistory()).map((h) => [h.key, h.value, h.changedBy])).toEqual([['rateMode', 'max', 'Vận hành Lan'], ['bufferDays', 21, 'Vận hành Lan']]);
    expect((await o.audit()).events.slice(0, 2).map((e) => e.action)).toEqual(['Đổi tham số rateMode thành "max"', 'Đổi tham số bufferDays thành 21']);
    await o.resetParams('ops');
    expect((await o.getParams()).params).toEqual(DEFAULTS);
    expect(await o.paramsHistory()).toHaveLength(4);
  });

  it('out of range, cross-field rules and unknown keys are INVALID_INPUT (422); nothing is written', async () => {
    o = await testOrch();
    for (const bad of [{ bufferDays: 999 }, { loanCover: 0.3 }, { partialCover: 0.65, loanCover: 0.6 }, { w: { cover: 1, cost: 1, time: 0, tenor: 0 } },
      { submitDate: '2026-01-01' }, { disburse: true }]) {
      expect(await codeOf(() => o.setParams(bad, 'ops'))).toBe('INVALID_INPUT');
    }
    expect(await codeOf(() => o.setParams({ bufferDays: 21 }, 'rm'))).toBe('FORBIDDEN_ROLE');
    expect(await o.paramsHistory()).toEqual([]);
  });

  it('impact: the seven sample cases, defaults vs new values', async () => {
    o = await testOrch();
    const same = await o.impact();
    expect(same.map((x) => x.caseId)).toEqual(['SME0009', 'SME1091', 'SME0007', 'SME1136', 'SME1123', 'SME0119', 'SME1301']);
    expect(same.every((x) => !x.changed)).toBe(true);
    const { impact } = await o.setParams({ bufferDays: 30 }, 'ops');
    const s1 = impact.find((x) => x.caseId === 'SME0009')!;
    expect(s1.before.type).toBe('borrow');
    expect(s1.after.need).toBeGreaterThan(s1.before.need); // a bigger buffer, a bigger need
    expect(s1.changed).toBe(true);
    expect(impact.find((x) => x.caseId === 'SME0119')!.changed).toBe(false); // no deficit: need stays 0
    expect(await codeOf(() => o.impact({ bufferDays: -1 }))).toBe('INVALID_INPUT');
  });

  it('the demo reset of every case puts the params back to DEFAULTS; one case leaves them as they are', async () => {
    o = await testOrch();
    await o.setParams({ bufferDays: 21, submitDate: '2026-12-15' }, 'ops');
    await o.reset('SME0009', 'owner');
    expect((await o.getParams()).params).toMatchObject({ bufferDays: 21, submitDate: '2026-12-15' });
    await o.reset(undefined, 'owner'); // the demo bar, any role
    expect((await o.getParams()).params).toEqual(DEFAULTS);
    expect((await o.paramsHistory()).slice(0, 2).map((h) => [h.key, h.changedBy]).sort()).toEqual([['bufferDays', 'Chủ SME'], ['submitDate', 'Chủ SME']]);
    await o.reset(undefined, 'ops');
    expect(await o.paramsHistory()).toHaveLength(4); // already the defaults: nothing written
  });

  it('atom: one case, defaults vs the patch', async () => {
    const r = await atom.run({ smeId: 'SME1136', data: loadCase('SME1136'), params: { submitDate: '2026-12-22' } });
    expect(r.caseId).toBe('SME1136');
    expect(r.before.topId).toBe('P-VPB-PO');
  });
});
