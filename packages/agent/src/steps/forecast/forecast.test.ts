import { describe, expect, it } from 'vitest';
import { loadCase } from '@biz/data';
import { resolveParams } from '../../../params.ts';
import { practice } from '../test-support.ts';
import { atom, forecastCase } from './index.ts';

const P = resolveParams();
const cf = (id: string) => forecastCase(loadCase(id), P).cf;

describe('forecast', () => {
  // [ASM §AppA-RefCash] lowest balance, its week and the first negative week, as practice_t1_cashflow.csv.
  it('matches the practice set on 50/50 cases', () => {
    const rows = practice('practice_t1_cashflow.csv');
    const got = rows.map((r) => {
      const f = cf(r.case_id!);
      return [r.case_id, f.minB, f.minWeek, f.firstNeg ?? ''].join(',');
    });
    const want = rows.map((r) => [r.case_id, Number(r.so_du_thap_nhat_vnd), Number(r.tuan_so_du_thap_nhat), r.tuan_am_dau_tien].join(','));
    expect(rows).toHaveLength(50);
    expect(got).toEqual(want);
  });

  // [ASM §6.2-Forecast] the factual deficit is kept apart from the buffer; the need adds them.
  it('SME0009: deficit apart from buffer, need rounded up to a million', () => {
    const f = cf('SME0009');
    expect(f.weeks).toHaveLength(26);
    expect(f.fileMatch).toBe(true);
    expect([f.deficit, f.buffer, f.need, f.status]).toEqual([-f.minB, 345_848_000, 5_306_000_000, 'deficit']);
    expect(f.need).toBe(Math.ceil((f.deficit + f.buffer) / 1e6) * 1e6);
    expect(f.traced.need).toMatchObject({ value: 5_306_000_000, display: '5,31 tỷ', source: { table: 'weekly_cashflow_forecast' } });
    expect(f.traced.deficit.value).toBe(f.deficit);
    expect(f.traced.buffer.formula).toContain('ĐỀ XUẤT');
  });

  it('no negative week: need 0, thin weeks flagged (SME0119)', () => {
    const f = cf('SME0119');
    expect([f.need, f.status, f.firstNeg]).toEqual([0, 'thin', null]);
    expect(f.thinWeeks.length).toBeGreaterThan(0);
  });

  it('no critical date in the data: first day of the first negative week, labelled ASSUMPTION (SME0007)', () => {
    const f = cf('SME0007');
    expect(f.criticalAssumed).toBe(true);
    expect(f.critical).toBe(f.weeks[f.firstNeg! - 1]!.start);
    expect(f.criticalSrc).toMatch(/^ASSUMPTION/);
  });

  it('atom prints the 26 weeks of SME0009', async () => {
    const out = await atom.run({ smeId: 'SME0009', data: loadCase('SME0009'), params: {} });
    expect(out.weeks.map((w) => w.k)).toEqual(Array.from({ length: 26 }, (_, i) => i + 1));
  });
});
