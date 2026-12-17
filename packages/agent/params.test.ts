import { describe, expect, it } from 'vitest';
import { Params } from '@biz/contracts';
import { DEFAULTS, resolveParams } from './params.ts';
import { prototype } from './src/steps/test-support.ts';

describe('params', () => {
  // [ASM §5.3] the ĐỀ XUẤT values are the prototype's and pass the contract's ranges.
  it('DEFAULTS equal the prototype and parse with Params', () => {
    // The RM attention thresholds are this port's own: the prototype has no portfolio [ASM §AppC-N1].
    const { callDays, watchDays, ...engine } = DEFAULTS;
    expect(engine).toEqual(prototype().DEFAULTS);
    expect([callDays, watchDays]).toEqual([7, 90]);
    expect(Params.parse(DEFAULTS)).toEqual(DEFAULTS);
  });

  it('a patch overrides; null and undefined keep the default; DEFAULTS stay untouched', () => {
    const P = resolveParams({ bufferDays: 21, submitDate: '2026-12-15', minAmount: undefined });
    expect([P.bufferDays, P.submitDate, P.minAmount]).toEqual([21, '2026-12-15', 50_000_000]);
    P.w.cover = 0;
    expect(DEFAULTS.w.cover).toBe(0.34);
  });

  it('out-of-range values are refused', () => {
    expect(() => resolveParams({ bufferDays: 999 })).toThrow();
    expect(() => resolveParams({ partialCover: 0.7, loanCover: 0.6 })).toThrow();
  });
});
