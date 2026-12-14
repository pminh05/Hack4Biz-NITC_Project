import { describe, expect, it } from 'vitest';
import { dm, dmy, pct, short, vnd } from './format.ts';
import { prototype } from './test-support.ts';

const E = prototype();
const money = [0, 499, 500, 45_000, 999_999, 1_000_000, 12_400_000, 999_999_999, 1e9, 5_306_000_000, -4_959_512_000, NaN];

describe('format', () => {
  it('vnd and short equal the prototype', () => {
    expect(money.map(vnd)).toEqual(money.map((x) => E.vnd(x as never)));
    expect(money.map(short)).toEqual(money.map((x) => E.short(x as never)));
    expect([vnd(null), short(undefined)]).toEqual(['N/A', 'N/A']);
    expect(short(5_306_000_000)).toBe('5,31 tỷ');
  });

  it('dmy, dm and pct', () => {
    expect([dmy('2026-12-03'), dmy(''), dm('2026-12-25')]).toEqual(['03/12/2026', '—', '25/12']);
    const rates = [0, 0.005, 0.0995, 0.125, 0.204, 1];
    expect(rates.map(pct)).toEqual(rates.map((x) => E.pct(x as never)));
    expect(pct(0.125)).toBe('12,5%');
  });
});
