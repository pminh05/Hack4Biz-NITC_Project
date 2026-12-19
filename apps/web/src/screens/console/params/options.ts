import { PARAM_RANGES, type Params, type Weights } from '@biz/contracts';
import { LANG, ui } from '../../../copy/index.ts';
import { dm, pct, short } from '../../../lib/format.ts';

// The preset buttons of Ops › Tham số, as in ref/prototype/main_logic.js (opsP). The defaults ("mặc định",
// "Khôi phục mặc định") come from GET /params (`defaults`), never from a copy here [ASM §5.3].

const U = ui.console.params.units;
const W1: Weights = { cover: 0.34, cost: 0.36, time: 0.16, tenor: 0.14 }; // the prototype's preset "W1"
const W2: Weights = { cover: 0.3, cost: 0.3, time: 0.2, tenor: 0.2 };

export type Key = keyof typeof ui.console.params.rows;
export type Option = { value: Params[Key]; label: string };

const days = (xs: number[]) => xs.map((v) => ({ value: v, label: U.days(v) }));
const money = (xs: number[]) => xs.map((v) => ({ value: v, label: short(v) }));
const share = (xs: number[]) => xs.map((v) => ({ value: v, label: pct(v) }));

/** Preset values of each editable parameter, in the prototype's order. */
export const OPTIONS: Record<Key, Option[]> = {
  bufferDays: days([7, 14, 21, 30]),
  bufferMin: money([0, 30_000_000, 100_000_000]),
  submitDate: [{ value: '', label: U.evalDay }, { value: '2026-12-10', label: dm('2026-12-10') }, { value: '2026-12-15', label: dm('2026-12-15') }],
  loanCover: share([0.6, 0.7, 0.8]),
  partialCover: share([0.35, 0.45, 0.55]),
  minAmount: money([0, 50_000_000, 200_000_000]),
  structuralPP: [0, 0.005, 0.02].map((v) => ({ value: v, label: U.pp(LANG === 'vi' ? String(v * 100).replace('.', ',') : String(v * 100)) })),
  rateMode: [{ value: 'cic', label: U.rateCic }, { value: 'max', label: U.rateMax }],
  tenorRule: [{ value: 'strict', label: U.strict }, { value: 'soft', label: U.soft }],
  revUnsecuredCap: [{ value: 2_000_000_000, label: short(2_000_000_000) }, { value: 8_000_000_000, label: U.catalogue }],
  w: [{ value: W1, label: U.w1 }, { value: W2, label: U.w2 }],
  youngBonus: share([0, 0.1, 0.2]),
  minUseDays: days([3, 7, 14]),
  marketplaceDays: days([14, 30, 45]),
  callDays: days([7, 14, 21]),
  watchDays: days([60, 90, 120]),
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
