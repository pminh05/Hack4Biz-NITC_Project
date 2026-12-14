import { describe, expect, it } from 'vitest';
import { loadCase } from '@biz/data';
import { resolveParams } from '../../../params.ts';
import { analyzeCase, atom } from './index.ts';

const run = (id: string) => analyzeCase(loadCase(id), resolveParams());

describe('analyze', () => {
  // [ASM §6.2-Analyze] every cause names its evidence and the data it comes from.
  it('SME0009: causes with evidence and source', () => {
    const { causes, an } = run('SME0009');
    expect(causes.length).toBeGreaterThan(0);
    for (const x of causes) expect([x.k, x.ev, x.src].every(Boolean)).toBe(true);
    expect(an.traced.arOpen.value).toBe(an.arOpen);
  });

  it('SME1123: the loss-making order is named', () => {
    const { causes, an } = run('SME1123');
    expect(an.lossOrders.length).toBeGreaterThan(0);
    expect(causes.map((x) => x.k)).toContain('Đơn hàng lỗ');
  });

  it('SME0007: margin below operating cost ratio is structural', () => {
    const { an, causes } = run('SME0007');
    expect(an.structural).toBe(true);
    expect(causes.map((x) => x.k)).toContain('Biên gộp không đủ bù chi phí vận hành');
  });

  it('no shortage and no thin week: no cause (SME0003)', () => {
    const { cf, causes } = run('SME0003');
    expect(cf.status).toBe('ok');
    expect(causes).toEqual([]);
  });

  it('atom returns ctx, metrics and causes', async () => {
    const out = await atom.run({ smeId: 'SME0009', data: loadCase('SME0009'), params: {} });
    expect(Object.keys(out)).toEqual(['ctx', 'an', 'causes']);
  });
});
