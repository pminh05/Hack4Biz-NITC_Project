import { describe, expect, it } from 'vitest';
import { loadCase } from '@biz/data';
import { resolveParams } from '../../../params.ts';
import { atom, byRank, rankCase } from './index.ts';

const run = (id: string) => rankCase(loadCase(id), resolveParams());

describe('rank', () => {
  it.each(['SME0009', 'SME1091', 'SME1136', 'SME0007'])('%s: on time first, then score', (id) => {
    const { eligible } = run(id);
    for (let i = 1; i < eligible.length; i++) expect(byRank(eligible[i - 1]!, eligible[i]!)).toBeLessThanOrEqual(0);
    const firstLate = eligible.findIndex((e) => !e.onTime);
    if (firstLate >= 0) expect(eligible.slice(firstLate).every((e) => !e.onTime)).toBe(true);
  });

  // [ASM §5.1] market and VPBank cases do not mix catalogues.
  it('SME1091 (VPBank scope) shows only VPBank products', () => {
    const { eligible, excluded } = run('SME1091');
    expect([...eligible, ...excluded].every((e) => e.isVPB)).toBe(true);
  });

  it('SME0009 (market scope) shows no tu_van_vpbank product', () => {
    const d = loadCase('SME0009');
    const vpbOnly = new Set(d.products.filter((p) => p.pham_vi === 'tu_van_vpbank').map((p) => p.ma_san_pham));
    const { eligible, excluded } = run('SME0009');
    expect([...eligible, ...excluded].some((e) => vpbOnly.has(e.id))).toBe(false);
  });

  it('atom splits eligible into feasible and not feasible', async () => {
    const out = await atom.run({ smeId: 'SME0009', data: loadCase('SME0009'), params: {} });
    expect(out.feasible.length + out.notFeasible.length).toBe(out.eligible.length);
  });
});
