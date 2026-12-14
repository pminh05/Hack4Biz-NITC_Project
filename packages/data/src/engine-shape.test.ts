// Conformance of @biz/contracts step schemas with the prototype engine fed by @biz/data.
// It lives here, not in contracts, because contracts must not depend on data (data depends on contracts).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  Analysis, Eligibility, Evaluation, Feasibility, Forecast, Gate, Ranking, Recommendation, Scope,
} from '@biz/contracts';
import { loadCase, repoRoot } from './index.ts';

type Result = Record<string, unknown> & { type: string; top: { id: string; amount: number } | null; vpb: { status: string } | null };
const body = readFileSync(join(repoRoot(), 'ref/prototype/engine_body.js'), 'utf8');
const engine = new Function(body)() as { evaluate(c: unknown, d: unknown, over?: object): Result };

function run(id: string, over: object = {}): Result {
  const data = loadCase(id);
  return engine.evaluate(data.case, data, over);
}

/** Parse every step schema; return all issues so a failure says which field broke. */
function issues(r: Result) {
  const checks = {
    Forecast: Forecast.safeParse(r.cf),
    Analysis: Analysis.safeParse(r),
    Eligibility: Eligibility.safeParse(r.evals),
    Feasibility: Feasibility.safeParse(r.evals),
    Ranking: Ranking.safeParse(r),
    Gate: Gate.safeParse(r.gate),
    Scope: Scope.safeParse(r.vpb),
    Recommendation: Recommendation.safeParse(r),
    Evaluation: Evaluation.safeParse(r),
    'Evaluation (stored JSON)': Evaluation.safeParse(JSON.parse(JSON.stringify(r))),
  };
  return Object.entries(checks).flatMap(([name, res]) => (res.error?.issues ?? []).map((i) => `${name}: ${i.path.join('.')} ${i.message}`));
}

// The 7 sample cases and their expected outcome (docs/plans/P03-engine.md).
const SAMPLES = [
  ['SME0009', 'borrow', 'P-MB-WC', 5_306_000_000],
  ['SME1091', 'borrow', 'P-VPB-FACT', 4_035_000_000],
  ['SME0007', 'no_borrow', null, null],
  ['SME1136', 'borrow', 'P-VPB-PO', 3_890_000_000],
  ['SME1123', 'no_borrow', null, null],
  ['SME0119', 'none_thin', null, null],
  ['SME1301', 'no_borrow', null, null],
] as const;

describe('prototype evaluate output parses with the step schemas', () => {
  it.each(SAMPLES)('%s: %s %s', (id, type, top, amount) => {
    const r = run(id);
    expect(issues(r)).toEqual([]);
    expect([r.type, r.top?.id ?? null, r.top?.amount ?? null]).toEqual([type, top, amount]);
  });

  // Branches the samples do not reach with default params.
  it.each([
    ['SME1136', { submitDate: '2026-12-15' }, 'partial', null],
    ['SME0003', {}, 'none', null],
    ['SME0006', {}, 'not_eligible', null],
    ['SME0004', {}, 'borrow', 'blocked'],
    ['SME0009', {}, 'borrow', 'eligible'],
  ] as const)('%s %j: %s, VPBank option %s', (id, over, type, vpb) => {
    const r = run(id, over);
    expect(issues(r)).toEqual([]);
    expect(r.type).toBe(type);
    if (vpb) expect(r.vpb?.status).toBe(vpb);
  });
});
