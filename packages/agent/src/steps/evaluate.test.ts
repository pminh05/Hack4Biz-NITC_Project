// The port against the prototype on every case, plus checks that need every case: amounts and traced figures.
import { isDeepStrictEqual } from 'node:util';
import { describe, expect, it } from 'vitest';
import { Evaluation, TracedNumber, type CaseData } from '@biz/contracts';
import { listCases, loadCase } from '@biz/data';
import { evaluate } from './evaluate.ts';
import { prototype, withoutTraced } from './test-support.ts';

const E = prototype();
const all: CaseData[] = listCases().map((c) => loadCase(c.sme_id));

/** Cases whose TS output is not strictly deep-equal to the prototype's (TracedNumber records left out). */
const mismatches = (cases: CaseData[], over: object): string[] =>
  cases.filter((d) => !isDeepStrictEqual(withoutTraced(evaluate(d, over)), E.evaluate(d.case, d, over))).map((d) => d.case.sme_id);

describe('evaluate equals the prototype', () => {
  it('on all 1350 cases with default params', () => {
    expect(all).toHaveLength(1350);
    expect(mismatches(all, {})).toEqual([]);
  }, 120_000);

  // Every 5th case under params that reach other branches: submit date, rate ceiling, soft tenor, bigger buffer.
  it.each([
    { submitDate: '2026-12-15' },
    { rateMode: 'max', tenorRule: 'soft' },
    { bufferDays: 30, minAmount: 200_000_000, partialCover: 0.3 },
  ])('on a sample with %j', (over) => {
    expect(mismatches(all.filter((_, i) => i % 5 === 0), over)).toEqual([]);
  }, 60_000);
});

describe('on every case', () => {
  const results = all.map((d) => evaluate(d));

  it('parses as the Evaluation contract', () => {
    const bad = results.filter((r) => !Evaluation.safeParse(r).success).map((r) => r.c.sme_id);
    expect(bad).toEqual([]);
  });

  // [ASM §6.4-P5] every traced figure has a source table, column, rows and formula.
  it('every TracedNumber parses', () => {
    const bad = results.flatMap((r) => {
      const records = [r.cf.traced, r.an.traced, ...r.evals.map((e) => e.traced)];
      return records.flatMap((t) => Object.entries(t)).filter(([, v]) => !TracedNumber.safeParse(v).success).map(([k]) => r.c.sme_id + ' ' + k);
    });
    expect(bad).toEqual([]);
  });

  // [ASM §6.2-Evaluate] min(need, product cap, source × advance rate), rounded down to a million.
  it('no amount exceeds the need, the product cap or the source value', () => {
    const bad = results.flatMap((r) =>
      r.evals
        .filter((e) => e.amount > r.cf.need || (e.cap > 0 && e.amount > e.cap) || e.amount > (e.srcCap ?? Infinity) || e.amount % 1e6 !== 0)
        .map((e) => r.c.sme_id + ' ' + e.id),
    );
    expect(bad).toEqual([]);
  });

  // One product funds the need, so its source is funded once; the rest is left to non-loan options.
  it('the advice funds one source once and the remainder adds up', () => {
    for (const r of results) {
      if (!r.top) {
        expect(r.remaining).toBe(r.cf.need);
        continue;
      }
      expect(r.feasible).toContain(r.top);
      expect(r.top.amount).toBeLessThanOrEqual(r.top.srcCap ?? Infinity);
      expect(r.top.amount + r.remaining).toBe(r.cf.need);
    }
  });
});
