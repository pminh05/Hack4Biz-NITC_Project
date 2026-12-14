import { PARAM_RANGES, type Params, type Weights } from '@biz/contracts';
import { vi } from '../../../copy/vi.ts';
import { pct, short } from '../format.ts';

// The preset buttons of Ops › Tham số, as in ref/prototype/main_logic.js (opsP). DEFAULTS mirrors
// packages/agent/params.ts (the web app does not depend on @biz/agent): it marks "mặc định" and feeds
// "Khôi phục mặc định". Keep the two in step.

export const DEFAULTS: Params = {
  evalDate: '2026-12-03', submitDate: '', bufferDays: 14, bufferMin: 30_000_000, minAmount: 50_000_000, loanCover: 0.7,
  partialCover: 0.45, structuralPP: 0.005, rateMode: 'cic', cicFactor: [0.15, 0.55, 0.85, 1, 1], youngBonus: 0.1,
  tenorRule: 'strict', revUnsecuredCap: 2_000_000_000, minUseDays: 7, marketplaceDays: 30,
  w: { cover: 0.34, cost: 0.36, time: 0.16, tenor: 0.14 }, wUrgent: { cover: 0.3, cost: 0.16, time: 0.4, tenor: 0.14 },
};

const U = vi.console.params.units;
const W2: Weights = { cover: 0.3, cost: 0.3, time: 0.2, tenor: 0.2 };

export type Key = keyof typeof vi.console.params.rows;
export type Option = { value: Params[Key]; label: string };

const days = (xs: number[]) => xs.map((v) => ({ value: v, label: U.days(v) }));
const money = (xs: number[]) => xs.map((v) => ({ value: v, label: short(v) }));
const share = (xs: number[]) => xs.map((v) => ({ value: v, label: pct(v) }));

/** Preset values of each editable parameter, in the prototype's order. */
export const OPTIONS: Record<Key, Option[]> = {
  bufferDays: days([7, 14, 21, 30]),
  bufferMin: money([0, 30_000_000, 100_000_000]),
  submitDate: [{ value: '', label: U.evalDay }, { value: '2026-12-10', label: '10/12' }, { value: '2026-12-15', label: '15/12' }],
  loanCover: share([0.6, 0.7, 0.8]),
  partialCover: share([0.35, 0.45, 0.55]),
  minAmount: money([0, 50_000_000, 200_000_000]),
  structuralPP: [0, 0.005, 0.02].map((v) => ({ value: v, label: U.pp(String(v * 100).replace('.', ',')) })),
  rateMode: [{ value: 'cic', label: U.rateCic }, { value: 'max', label: U.rateMax }],
  tenorRule: [{ value: 'strict', label: U.strict }, { value: 'soft', label: U.soft }],
  revUnsecuredCap: [{ value: 2_000_000_000, label: '2 tỷ' }, { value: 8_000_000_000, label: U.catalogue }],
  w: [{ value: DEFAULTS.w, label: U.w1 }, { value: W2, label: U.w2 }],
  youngBonus: share([0, 0.1, 0.2]),
  minUseDays: days([3, 7, 14]),
  marketplaceDays: days([14, 30, 45]),
};

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Index of the preset equal to the current value, or -1 when ops typed another value. */
export const picked = (k: Key, value: unknown) => OPTIONS[k].findIndex((o) => same(o.value, value));

/** How a current value reads when it is none of the presets. */
export const shown = (k: Key, v: unknown) =>
  OPTIONS[k][picked(k, v)]?.label ?? (typeof v === 'number' ? (v < 1 ? pct(v) : v >= 1e6 ? short(v) : String(v)) : String(v));

/** Numeric keys a value can be typed for, with their allowed range [ASM §5.3]. */
export const NUMERIC = (Object.keys(OPTIONS) as Key[]).filter((k): k is Key & keyof typeof PARAM_RANGES => k in PARAM_RANGES);

/** The client-side range check; the API checks again (INVALID_INPUT 422), including partialCover < loanCover. */
export function outOfRange(k: keyof typeof PARAM_RANGES, v: number): boolean {
  const r: { min: number; max: number; int?: boolean } = PARAM_RANGES[k];
  return !Number.isFinite(v) || v < r.min || v > r.max || (!!r.int && !Number.isInteger(v));
}
