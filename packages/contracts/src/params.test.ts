import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Params, ParamsPatch } from './params.ts';

// DEFAULTS of the prototype engine, loaded the way ref/prototype/qa.js loads it.
const body = readFileSync(new URL('../../../ref/prototype/engine_body.js', import.meta.url), 'utf8');
const { DEFAULTS } = new Function(body)() as { DEFAULTS: Record<string, unknown> };
const withOver = (over: Record<string, unknown>) => Params.safeParse({ ...DEFAULTS, ...over });

describe('Params', () => {
  it('accepts the prototype DEFAULTS', () => {
    expect(Params.safeParse(DEFAULTS).error?.issues ?? []).toEqual([]);
  });

  // [ASM §AppC-N1] the RM thresholds: a full set without them reads 7 and 90 days; a patch never fills them.
  it('fills the attention thresholds on a full set, never on a patch', () => {
    expect(Params.parse(DEFAULTS)).toMatchObject({ callDays: 7, watchDays: 90 });
    expect(ParamsPatch.parse({ bufferDays: 21 })).toEqual({ bufferDays: 21 });
    expect(withOver({ callDays: 90, watchDays: 90 }).success).toBe(false);
  });

  // Every option of the prototype ops screen (main_logic.js, opsP.params) must be inside the ranges.
  it.each([
    ['bufferDays', [7, 14, 21, 30]],
    ['bufferMin', [0, 30_000_000, 100_000_000]],
    ['submitDate', ['', '2026-12-10', '2026-12-15']],
    ['loanCover', [0.6, 0.7, 0.8]],
    ['partialCover', [0.35, 0.45, 0.55]],
    ['minAmount', [0, 50_000_000, 200_000_000]],
    ['structuralPP', [0, 0.005, 0.02]],
    ['rateMode', ['cic', 'max']],
    ['tenorRule', ['strict', 'soft']],
    ['revUnsecuredCap', [2_000_000_000, 8_000_000_000]],
    ['w', [{ cover: 0.3, cost: 0.3, time: 0.2, tenor: 0.2 }]],
  ] as const)('accepts every ops-screen option of %s', (key, values) => {
    for (const v of values) expect(withOver({ [key]: v }).success, `${key}=${JSON.stringify(v)}`).toBe(true);
  });

  it.each([
    ['bufferDays out of range', { bufferDays: 90 }],
    ['bufferDays not whole', { bufferDays: 7.5 }],
    ['loanCover above 1', { loanCover: 1.2 }],
    ['partial not below borrow', { partialCover: 0.7, loanCover: 0.6 }],
    ['weights not adding to 1', { w: { cover: 0.3, cost: 0.3, time: 0.2, tenor: 0.1 } }],
    ['cicFactor decreasing', { cicFactor: [0.5, 0.4, 0.85, 1, 1] }],
    ['submitDate before evalDate', { submitDate: '2026-12-01' }],
    ['unknown rateMode', { rateMode: 'min' }],
  ])('rejects %s', (_, over) => {
    expect(withOver(over).success).toBe(false);
  });

  it('ParamsPatch takes a partial override and checks each field', () => {
    expect(ParamsPatch.parse({ bufferDays: 21 })).toEqual({ bufferDays: 21 });
    expect(ParamsPatch.safeParse({ bufferDays: -1 }).success).toBe(false);
  });
});
