import { describe, expect, it } from 'vitest';
import { adoptionByYear, bcVars, compute, parseBusinessCase, parseNumber, parsePercent, resultsTable } from './business-case.ts';

describe('numbers', () => {
  it('reads Vietnamese and plain formats', () => {
    expect([parseNumber('1.200'), parseNumber('1,5'), parseNumber('1.200,5'), parseNumber('0.25'), parseNumber('-30')]).toEqual([1200, 1.5, 1200.5, 0.25, -30]);
    expect(parseNumber('[ĐIỀN: số]')).toBeNull();
    expect(parseNumber('')).toBeNull();
  });
  it('reads percentages and adoption by year, repeating the last', () => {
    expect([parsePercent('12%'), parsePercent('12'), parsePercent('0,12')]).toEqual([0.12, 0.12, 0.12]);
    expect(adoptionByYear('20%, 50%', 4)).toEqual([0.2, 0.5, 0.5, 0.5]);
  });
});

describe('Appendix B model', () => {
  const s = { rate: 0.12, adoption: [0.2, 0.5, 0.8] };
  it('computes totals, NPV, ROI and interpolated payback', () => {
    const r = compute(1800, 150, 3600, s);
    expect(r.years.net).toEqual([-1800, 690, 1725, 2760]);
    expect([r.opex, r.benefit, r.total, r.net]).toEqual([225, 5400, 2025, 3375]);
    expect(r.npv).toBeCloseTo(-1800 + 690 / 1.12 + 1725 / 1.12 ** 2 + 2760 / 1.12 ** 3, 6);
    expect(r.roi).toBeCloseTo(3375 / 2025, 9);
    expect(r.payback).toBeCloseTo(12 + (12 * 1110) / 1725, 9); // cumulative turns positive in year 2
  });
  it('charges fixed OpEx in full every year, whatever the adoption', () => {
    const r = compute(1800, 150, 3600, s, 400);
    expect(r.years.opex).toEqual([0, 430, 475, 520]);
    expect([r.opex, r.benefit]).toEqual([1425, 5400]);
  });
  it('never pays back when benefit does not exceed OpEx', () => {
    expect(compute(100, 50, 50, s).payback).toBeNull();
    expect(compute(0, 0, 0, s)).toMatchObject({ roi: null, payback: 0 });
  });
});

describe('BUSINESS_CASE.md', () => {
  const md = [
    '| Khóa | Giá trị | Ghi chú |',
    '| --- | --- | --- |',
    '| `years` | 3 | |',
    '| `discount_rate` | 12% | |',
    '| `adoption` | 20%, 50%, 80% | |',
    '| `unit` | triệu đồng | |',
    '',
    '| Khoản | Loại | Thấp | Cơ sở | Cao | Nguồn |',
    '| --- | --- | --- | --- | --- | --- |',
    '| Xây | CapEx | 2.000 | 1.800 | 1.500 | x |',
    '| Chạy | OpEx | 150 | 150 | 150 | |',
    '| Giờ RM | Lợi ích | [ĐIỀN: số] | 3.600 | 4.000 | |',
    '| Lạ | Khác | 1 | 1 | 1 | |',
  ].join('\n');
  const bc = parseBusinessCase(md);
  it('sums rows by kind per scenario and warns on blanks and unknown kinds', () => {
    expect(bc.rows.map((r) => r.kind)).toEqual(['CapEx', 'OpEx', 'Lợi ích']);
    expect(bc.results.base.capex).toBe(1800);
    expect(bc.results.low.benefit).toBe(0);
    expect(bc.warnings.map((w) => w.msg).join('\n')).toMatch(/cột Thấp chưa là số[\s\S]*Khác/);
    expect(bc.hoursPerFte).toBe(1760); // missing: Appendix B default, with a warning
  });
  it('gives vi-VN variables and the results table', () => {
    const v = bcVars(bc);
    expect(v['bc.capex.base']).toBe('1.800');
    expect(v['bc.roi.base']).toBe('166,7%');
    expect(v['bc.payback.base']).toBe('19,7 tháng');
    expect(v['bc.payback.low']).toBe('[ĐIỀN: business case, kịch bản thấp]'); // a blank input, not a figure computed with 0
    expect(v['bc.capex.low']).toBe('[ĐIỀN: business case, kịch bản thấp]');
    expect(v['bc.discount_rate']).toBe('12%');
    expect(resultsTable(bc)).toContain('| NPV (chiết khấu 12%) | ');
  });
});
