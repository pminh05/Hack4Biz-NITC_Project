// "Mức cần chú ý" on the sample cases and on the whole VPBank book [ASM §AppC-N1] [ASM §6.4-P5].
import { Attention } from '@biz/contracts';
import { listCases, loadCase } from '@biz/data';
import { describe, expect, it } from 'vitest';
import { resolveParams } from '../../params.ts';
import { lateScenario } from '../orchestrator/view/late.ts';
import { evaluate } from '../steps/index.ts';
import { attention, byAttention, daysToShortage } from './index.ts';

const P = resolveParams({});
const full = (id: string, over = {}) => {
  const d = loadCase(id), r = evaluate(d), p = resolveParams(over);
  const docs = { have: d.docs.filter((x) => x.trang_thai === 'co_san').length, total: d.docs.length };
  return attention({ c: d.case, cf: r.cf, P: p, docs, run: { an: r.an, late: lateScenario(r) } });
};
const before = (id: string, over = {}) => {
  const d = loadCase(id);
  return attention({ c: d.case, cf: evaluate(d).cf, P: resolveParams(over) });
};
const keys = (a: Attention) => a.reasons.map((r) => r.k);

describe('attention: named rules, the most serious one wins', () => {
  it('before consent: only the cash reasons, never CIC, documents or the books [ASM §6.4-P3]', () => {
    for (const id of ['SME0009', 'SME1091', 'SME0007', 'SME1136', 'SME1123', 'SME0119', 'SME1301']) {
      const a = before(id);
      expect(a.full).toBe(false);
      expect(keys(a).every((k) => ['soon', 'later', 'far', 'thin'].includes(k))).toBe(true);
    }
    expect(before('SME1136')).toMatchObject({ level: 'watch', reasons: [{ k: 'later', n: { value: 14, display: '14 ngày' } }] });
    expect(before('SME0119')).toMatchObject({ level: 'ok', reasons: [{ k: 'thin' }] });
  });

  it('after a full run, the sample cases', () => {
    expect(full('SME1136')).toMatchObject({ level: 'watch', full: true }); // Hoa: short in 14 days, late payers
    expect(keys(full('SME1136'))).toEqual(['later', 'late']);
    expect(keys(full('SME1091'))).toEqual(['cic', 'later', 'docs']); // Lan: CIC group 2
    expect(full('SME1091').level).toBe('call');
    expect(keys(full('SME0007'))).toEqual(['loss', 'later', 'late']); // Hùng: margin below operating cost
    expect(full('SME0007').level).toBe('call');
    expect(full('SME1123').level).toBe('call'); // Phong: a loss order
    expect(full('SME0009')).toMatchObject({ level: 'watch' }); // Minh: short in 21 days, one document missing
    expect(full('SME0119').level).toBe('watch'); // Thảo: no shortage, but late payers would make one
  });

  it('the thresholds are parameters: 21 days makes Minh "Cần gọi ngay"', () => {
    expect(before('SME0009', { callDays: 21 }).level).toBe('call');
    expect(before('SME0009', { callDays: 7, watchDays: 30 }).level).toBe('watch');
    const d = loadCase('SME0009');
    const far = attention({ c: d.case, cf: evaluate(d).cf, P: { evalDate: P.evalDate, callDays: 7, watchDays: 20 } });
    expect(far.reasons[0]).toMatchObject({ k: 'far', level: 'ok' });
  });

  it('every reason carries its figure, table, column, rows and formula [ASM §6.4-P5]', () => {
    for (const id of ['SME0007', 'SME1091', 'SME1123', 'SME0119']) {
      for (const r of full(id).reasons) {
        expect(r.n).not.toBeNull();
        expect(r.n!.source.rows).toBeTruthy();
        expect(r.n!.formula).toBeTruthy();
      }
    }
  });

  it('the VPBank book before consent: 80 to call, 250 to watch, 20 fine with the defaults', () => {
    const count = { call: 0, watch: 0, ok: 0 };
    for (const s of listCases().filter((c) => c.pham_vi_tu_van === 'chi_vpbank')) count[before(s.sme_id).level]++;
    expect(count).toEqual({ call: 80, watch: 250, ok: 20 });
  }, 60_000);

  it('daysToShortage counts from the assessment date to the first week below zero', () => {
    const d = loadCase('SME0009');
    expect(daysToShortage(evaluate(d).cf, P.evalDate)).toBe(21);
    expect(daysToShortage(evaluate(loadCase('SME0119')).cf, P.evalDate)).toBeNull();
  });

  it('book order: advice waiting for the RM first, then level, earliest shortage, larger need', () => {
    const row = (status: string, level: Attention['level'], shortFrom: string | null, need: number) =>
      ({ status, attention: { level, reasons: [], full: false }, shortFrom, need });
    const rows = [row('none', 'call', '2026-12-03', 1), row('none', 'watch', '2026-12-10', 1), row('pending', 'watch', '2026-12-17', 1),
      row('none', 'call', '2026-12-03', 9), row('none', 'ok', null, 0)];
    expect(rows.sort(byAttention).map((r) => [r.status, r.attention.level, r.need])).toEqual([
      ['pending', 'watch', 1], ['none', 'call', 9], ['none', 'call', 1], ['none', 'watch', 1], ['none', 'ok', 0],
    ]);
  });
});
