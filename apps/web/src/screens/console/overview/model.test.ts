import type { AttentionLevel } from '@biz/contracts';
import { expect, test } from 'vitest';
import { applyFilter, assessOf, byIndustry, byWeek, callFirst, NO_FILTER, totals, waiting, weekOf, type Row } from './model.ts';

const n = (value: number) => ({ value, display: `${value} ngày`, source: { table: 'weekly_cashflow_forecast' as const, column: 'ngay_bat_dau', rows: 'x' }, formula: '' });
let id = 0;
const row = (level: AttentionLevel, shortFrom: string | null, need: number, nganh = 'Cơ khí', extra: Partial<Row> = {}): Row => ({
  case_id: `C${++id}`, sme_id: `C${id}`, loai_hinh: 'TNHH', ma_nganh: 'x', nganh, tinh_thanh: 'Hà Nội', pham_vi_tu_van: 'chi_vpbank',
  rev12: 1e9, status: 'none', consented: false, type: null, need, shortFrom, docs: null, hasFlag: false, runId: null,
  attention: { level, full: false, reasons: shortFrom ? [{ k: level === 'call' ? 'soon' : 'later', level, n: n((Date.parse(shortFrom) - Date.parse('2026-12-03')) / 864e5) }] : [] },
  ...extra,
} as Row);

const rows = [
  row('call', '2026-12-03', 2e9, 'Cơ khí'),
  row('call', '2026-12-10', 5e9, 'Dệt may'),
  row('watch', '2026-12-17', 1e9, 'Cơ khí'),
  row('watch', '2026-12-17', 3e9, 'Dệt may', { status: 'pending' }),
  row('ok', null, 0, 'Dệt may'),
];

test('the assessment date is read back from a shortage reason', () => {
  expect(assessOf(rows)).toBe('2026-12-03');
  expect(weekOf('2026-12-19', '2026-12-03')).toBe('2026-12-17');
});

test('totals count levels, waiting advice and the money customers need', () => {
  const t = totals(rows);
  expect(t.levels).toEqual({ call: 2, watch: 2, ok: 1 });
  expect(t.pending).toBe(1);
  expect(t.need).toBe(11e9);
  expect(t.short).toBe(4);
  expect(t.noShort).toBe(1);
});

test('shortages bucket by forecast week, at least eight weeks shown', () => {
  const w = byWeek(rows, '2026-12-03');
  expect(w).toHaveLength(8);
  expect(w.slice(0, 3).map((b) => [b.start, b.call, b.watch, b.n])).toEqual([
    ['2026-12-03', 1, 0, 1], ['2026-12-10', 1, 0, 1], ['2026-12-17', 0, 2, 2],
  ]);
  expect(w[2]!.need).toBe(4e9);
  expect(w[2]!.needs).toEqual({ call: 0, watch: 4e9, ok: 0 });
  expect(w[3]!.n).toBe(0);
});

test('industries with the most calls come first', () => {
  expect(byIndustry(rows).map((b) => [b.name, b.call, b.watch, b.ok])).toEqual([['Dệt may', 1, 1, 1], ['Cơ khí', 1, 1, 0]]);
});

test('a clicked week and an industry narrow the rows together', () => {
  const f = { ...NO_FILTER, industry: 'Cơ khí', week: '2026-12-17' };
  expect(applyFilter(rows, f, '2026-12-03').map((r) => r.need)).toEqual([1e9]);
});

test('call first: most serious, soonest, largest; waiting advice is listed apart', () => {
  expect(callFirst(rows, 5).map((r) => r.need)).toEqual([2e9, 5e9, 1e9]);
  expect(waiting(rows).map((r) => r.need)).toEqual([3e9]);
});
