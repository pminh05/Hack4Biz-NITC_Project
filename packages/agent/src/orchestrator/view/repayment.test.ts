import { inLang, RepaymentPlan } from '@biz/contracts';
import { loadCase } from '@biz/data';
import { describe, expect, it } from 'vitest';
import { checkBanned } from '../../llm/index.ts';
import { evaluate } from '../../steps/index.ts';
import { repaymentPlan, schedule, TERMS } from './repayment.ts';

const plan = (id: string) => repaymentPlan(evaluate(loadCase(id)))!;
const term = (id: string, years: number) => plan(id).terms.find((t) => t.years === years)!;
const totals = (id: string, years: number, method: string) =>
  term(id, years).methods.find((m) => m.method === method)!.rows.map((y) => y.total.value);

describe('yearly schedules [ASM §2-Q3]', () => {
  // 1,200 tr at 10% over 3 years, worked by hand.
  const [amount, rate] = [1_200_000_000, 0.1];
  const rows = (method: 'equal' | 'annuity' | 'agreed') => schedule(amount, rate, 3, method).map((y) => [y.interest, y.principal]);

  it('equal principal: a third each year, interest on what is left', () => {
    expect(rows('equal')).toEqual([[120_000_000, 400_000_000], [80_000_000, 400_000_000], [40_000_000, 400_000_000]]);
  });

  it('annuity: 1,200 × 0.1 / (1 − 1.1⁻³) = 482.537764 tr every year', () => {
    expect(rows('annuity')).toEqual([[120_000_000, 362_537_764], [83_746_224, 398_791_540], [43_867_070, 438_670_696]]);
    expect(rows('annuity').map(([i, p]) => i! + p!)).toEqual([482_537_764, 482_537_764, 482_537_766]); // the last year takes the rounding
  });

  it('agreed principal: 1/6, 2/6, 3/6', () => {
    expect(rows('agreed')).toEqual([[120_000_000, 200_000_000], [100_000_000, 400_000_000], [60_000_000, 600_000_000]]);
  });

  it('the principal adds up to the amount and the later it comes back the more interest it costs; a zero rate works', () => {
    for (const n of TERMS) for (const q of [0, 0.088, 0.34]) {
      const interest = (['equal', 'annuity', 'agreed'] as const).map((m) => {
        const due = schedule(5_306_000_001, q, n, m);
        expect(due.reduce((s, y) => s + y.principal, 0)).toBe(5_306_000_001);
        expect(due.every((y) => y.principal > 0)).toBe(true);
        return due.reduce((s, y) => s + y.interest, 0);
      });
      expect(interest).toEqual([...interest].sort((a, b) => a - b));
    }
  });
});

describe('the plan against the cash of the business [ASM §AppC-N3] [ASM §6.4-P5]', () => {
  it('SME1091: year 1 is the forecast and half of last year, later years are last year', () => {
    // EBITDA 4,124,000,000 − 9,368,001,000 × 10.45%; 26 weeks net 734,884,000.
    const r = evaluate(loadCase('SME1091')), p = repaymentPlan(r)!;
    const last = r.an.months.reduce((s, m) => s + m.ebitda, 0) - Math.round(9_368_001_000 * 0.1045);
    expect(p.cash.map((n) => n.value)).toEqual([Math.round(734_884_000 + last / 2), last, last, last, last]);
    expect(RepaymentPlan.safeParse(p).success).toBe(true);
  });

  it('SME1091 over 2 years: equal principal is too heavy in year 1, agreed principal is covered but tight', () => {
    const t = term('SME1091', 2);
    expect(t.methods.map((m) => [m.method, m.fit, ...m.rows.map((y) => y.fit)])).toEqual([
      ['equal', 'short', 'short', 'ok'], ['annuity', 'short', 'short', 'ok'], ['agreed', 'tight', 'ok', 'tight'],
    ]);
    expect(t.methods[0]!.rows[0]!.left).toBeLessThan(0);
    expect(t.suggested).toBe('agreed');
    // 4,035 tr at 13.7%: 552.795 + 2,017.5 in year 1; over 3 years equal principal fits and costs least.
    expect(totals('SME1091', 2, 'equal')[0]).toBe(2_570_295_000);
    expect(term('SME1091', 3).suggested).toBe('equal');
  });

  it('SME0009 over 2 years: no method is comfortable, the fixed payment is the least tight', () => {
    const t = term('SME0009', 2);
    expect(t.methods.map((m) => m.fit)).toEqual(['tight', 'tight', 'tight']);
    expect(t.suggested).toBe('annuity');
  });

  it('no loan advised, no plan; cash below every payment, no method suggested', () => {
    expect(repaymentPlan(evaluate(loadCase('SME0007')))).toBeNull();
    const r = evaluate(loadCase('SME1091'));
    const poor = repaymentPlan({ ...r, an: { ...r.an, months: r.an.months.map((m) => ({ ...m, ebitda: 0 })) } })!;
    expect(poor.terms.every((t) => t.suggested === null && t.methods.every((m) => m.fit === 'short'))).toBe(true);
  });

  it('every formula reads in both languages with no loan-decision wording [ASM §6.4-P2]', async () => {
    for (const l of ['en', 'vi'] as const) {
      const p = await inLang(l, () => plan('SME1136'));
      const text = [...p.cash, ...p.terms.flatMap((t) => t.methods.flatMap((m) => [m.totalInterest, ...m.rows.map((y) => y.total)]))].map((n) => n.formula).join('\n');
      expect(checkBanned(text)).toEqual([]);
      expect(text).not.toMatch(/undefined|NaN|N\/A/);
    }
  });
});
