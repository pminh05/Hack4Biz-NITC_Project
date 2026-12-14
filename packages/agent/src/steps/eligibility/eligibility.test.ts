import { describe, expect, it } from 'vitest';
import { FailCode } from '@biz/contracts';
import { loadCase } from '@biz/data';
import { practice } from '../test-support.ts';
import { atom, eligibility, outOfScope, SCOPE_FAILS } from './index.ts';

const byCase = new Map<string, ReturnType<typeof eligibility>>();
const of = (id: string) => byCase.get(id) ?? byCase.set(id, eligibility(loadCase(id).case, loadCase(id).products)).get(id)!;

describe('eligibility', () => {
  // P12 finding 11: one scope test, tied to the two sentences eligibility writes (not to a word in them).
  it('outOfScope knows the two scope fails and nothing else; SME1091 (chi_vpbank) has market products out', () => {
    for (const text of SCOPE_FAILS) expect(outOfScope({ fails: [{ code: '§AppA-1', text }] })).toBe(true);
    expect(outOfScope({ fails: [{ code: '§AppA-1', text: 'Sản phẩm chỉ dành cho doanh nghiệp' }] })).toBe(false);
    const out = of('SME1091').filter(outOfScope);
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((e) => !e.id.startsWith('P-VPB'))).toBe(true);
  });

  // [ASM §AppA] phu_hop of practice_t1_eligibility.csv, every product in scope of the 50 cases.
  it('matches the practice set on 684/684 rows, with a reason on every exclusion', () => {
    const rows = practice('practice_t1_eligibility.csv');
    expect(rows).toHaveLength(684);
    const wrong: string[] = [];
    const noReason: string[] = [];
    for (const r of rows) {
      const e = of(r.case_id!).find((x) => x.id === r.ma_san_pham)!;
      if (Number(e.eligible) !== Number(r.phu_hop)) wrong.push(r.case_id + ' ' + r.ma_san_pham);
      if (!e.eligible && !e.fails.every((f) => FailCode.safeParse(f.code).success && f.text)) noReason.push(r.case_id + ' ' + r.ma_san_pham);
      if (e.eligible !== (e.fails.length === 0)) noReason.push(r.case_id + ' ' + r.ma_san_pham);
    }
    expect(wrong).toEqual([]);
    expect(noReason).toEqual([]);
  });

  // [ASM §5.1] a VPBank case keeps only VPBank products.
  it('VPBank case SME1091: every other provider fails §AppA-1', () => {
    const d = loadCase('SME1091');
    for (const e of of('SME1091')) {
      const p = d.products.find((x) => x.ma_san_pham === e.id)!;
      if (p.nha_cung_cap !== 'VPBank') expect(e.fails.map((f) => f.text)).toContain('Ngoài phạm vi chỉ VPBank');
    }
  });

  it('atom lists every catalogue product', async () => {
    const d = loadCase('SME0009');
    const out = await atom.run({ smeId: 'SME0009', data: d, params: {} });
    expect(out.map((e) => e.id)).toEqual(d.products.map((p) => p.ma_san_pham));
  });
});
