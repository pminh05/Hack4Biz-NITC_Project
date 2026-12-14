import { describe, expect, it } from 'vitest';
import { loadCase } from '@biz/data';
import { resolveParams } from '../../../params.ts';
import type { CaseRow, Fail } from '@biz/contracts';
import type { TracedEval } from '../feasibility/index.ts';
import type { Ranked } from '../rank/index.ts';
import { atom, scope, scopeCase } from './index.ts';

const run = (id: string) => scopeCase(loadCase(id), resolveParams()).vpb;

describe('scope', () => {
  // [ASM §6.3] market case led by another bank: show the VPBank option and what would make it better.
  it('SME0009: P-VPB-REV eligible, compared with the lead', () => {
    const v = run('SME0009');
    expect(v?.status).toBe('eligible');
    expect(v?.e.id).toBe('P-VPB-REV');
    expect(v?.lead.id).toBe('P-MB-WC');
    if (v?.status === 'eligible') expect(v.better.length).toBeGreaterThan(0);
  });

  it('SME0004: VPBank option blocked, with the failing conditions', () => {
    const v = run('SME0004');
    expect(v?.status).toBe('blocked');
    if (v?.status === 'blocked') expect(v.blockers.length).toBeGreaterThan(0);
  });

  // P12 finding 12: when no VPBank product passes, show the one nearest to passing, not the first in the catalogue.
  it('blocked: the VPBank product with the fewest failed conditions', () => {
    const fail = (n: number): Fail[] => Array.from({ length: n }, () => ({ code: '§AppA-3', text: 'Doanh thu dưới mức tối thiểu' }));
    const ev = (id: string, isVPB: boolean, fails: Fail[]) => ({ id, isVPB, eligible: !fails.length, fails }) as unknown as TracedEval;
    const lead = ev('P-MB-WC', false, []);
    const far = ev('P-VPB-A', true, fail(4)), near = ev('P-VPB-B', true, fail(1));
    const outside = ev('P-VPB-C', true, [{ code: '§AppA-1', text: 'Ngoài phạm vi tư vấn thị trường' }]);
    const ranked = { eligible: [lead], excluded: [far, near], feasible: [lead], notFeasible: [] } as Ranked;
    const v = scope({ pham_vi_tu_van: 'thi_truong' } as CaseRow, [outside, far, near, lead], ranked, lead);
    expect([v?.status, v?.e.id]).toEqual(['blocked', 'P-VPB-B']);
  });

  it('VPBank case SME1091: no separate VPBank alternative', () => {
    expect(run('SME1091')).toBeNull();
  });

  it('atom runs on its own', async () => {
    const out = await atom.run({ smeId: 'SME0009', data: loadCase('SME0009'), params: {} });
    expect(out?.status).toBe('eligible');
  });
});
