import { z } from 'zod';

// ĐỀ XUẤT parameters of the method [ASM §5.3]. Keys match DEFAULTS in ref/prototype/engine_body.js;
// default values live in packages/agent/params.ts (P03), not here.

type Range = { min: number; max: number; int?: boolean };

/** Allowed range of each numeric parameter; PUT /params outside it is a 422. */
export const PARAM_RANGES = {
  bufferDays: { min: 0, max: 60, int: true }, // [ASM §6.2-Forecast] buffer = max(days/30 × monthly opex, bufferMin)
  bufferMin: { min: 0, max: 200_000_000 },
  minAmount: { min: 0, max: 500_000_000 }, // smallest amount worth offering
  loanCover: { min: 0.5, max: 1 }, // cover ≥ this → "borrow"
  partialCover: { min: 0.2, max: 0.7 }, // cover ≥ this → "partial"
  structuralPP: { min: 0, max: 0.05 }, // [ASM §2-Q4] structural-loss gate margin
  youngBonus: { min: 0, max: 0.3 }, // rate factor added when the business is under 3 years old
  revUnsecuredCap: { min: 0, max: 8_000_000_000 }, // [ASM §AppA-10] P-VPB-REV cap when unsecured
  minUseDays: { min: 1, max: 30, int: true }, // [ASM §AppC-N4] floor on days of use
  marketplaceDays: { min: 1, max: 90, int: true }, // marketplace settlement delay (ASSUMPTION)
  // [ASM §AppC-N1] [ASM §AppC-N9] RM attention level: a shortage within callDays is "Cần gọi ngay", within watchDays "Theo dõi"
  callDays: { min: 0, max: 60, int: true },
  watchDays: { min: 30, max: 182, int: true },
} as const satisfies Record<string, Range>;

/**
 * The RM attention thresholds (days) [ASM §AppC-N1]. Not inputs of the engine: an evaluation stored before they
 * existed, or the prototype's DEFAULTS, reads these. Their reasons are in packages/agent/params.ts.
 */
export const ATTENTION_DAYS = { callDays: 7, watchDays: 90 } as const;

const ranged = (r: Range) => (r.int ? z.number().int() : z.number()).min(r.min).max(r.max);
const share = z.number().min(0).max(1);
const sumsToOne = (xs: number[]) => Math.abs(xs.reduce((s, x) => s + x, 0) - 1) < 1e-6;

// [ASM §6.2-Evaluate] score weights; they must add up to 1.
export const Weights = z
  .object({ cover: share, cost: share, time: share, tenor: share })
  .refine((w) => sumsToOne(Object.values(w)), 'weights must add up to 1');
export type Weights = z.infer<typeof Weights>;

const R = PARAM_RANGES;

/** Field-level rules only; use for partial updates. */
export const ParamsShape = z.object({
  evalDate: z.iso.date(),
  submitDate: z.union([z.iso.date(), z.literal('')]), // A-08: '' = count from evalDate
  bufferDays: ranged(R.bufferDays),
  bufferMin: ranged(R.bufferMin),
  minAmount: ranged(R.minAmount),
  loanCover: ranged(R.loanCover),
  partialCover: ranged(R.partialCover),
  structuralPP: ranged(R.structuralPP),
  rateMode: z.enum(['cic', 'max']), // CIC interpolation in the min–max band, or the band ceiling
  cicFactor: z
    .tuple([share, share, share, share, share])
    .refine((f) => f.every((x, i) => i === 0 || x >= f[i - 1]!), 'cicFactor must not decrease with CIC group'),
  youngBonus: ranged(R.youngBonus),
  tenorRule: z.enum(['strict', 'soft']), // soft: penalty past 1.25× tenor, out past 1.5×
  revUnsecuredCap: ranged(R.revUnsecuredCap),
  minUseDays: ranged(R.minUseDays),
  marketplaceDays: ranged(R.marketplaceDays),
  callDays: ranged(R.callDays),
  watchDays: ranged(R.watchDays),
  w: Weights,
  wUrgent: Weights,
});

// A full set reads the attention thresholds' defaults when they are missing; a patch (below) never fills them.
export const Params = ParamsShape.extend({
  callDays: ranged(R.callDays).default(ATTENTION_DAYS.callDays),
  watchDays: ranged(R.watchDays).default(ATTENTION_DAYS.watchDays),
}).superRefine((p, ctx) => {
  if (p.partialCover >= p.loanCover) {
    ctx.addIssue({ code: 'custom', path: ['partialCover'], message: 'partialCover must be below loanCover' });
  }
  if (p.callDays >= p.watchDays) {
    ctx.addIssue({ code: 'custom', path: ['callDays'], message: 'callDays must be below watchDays' });
  }
  if (p.submitDate && p.submitDate < p.evalDate) {
    ctx.addIssue({ code: 'custom', path: ['submitDate'], message: 'submitDate cannot be before evalDate' });
  }
});
export type Params = z.infer<typeof Params>;

/** A partial override, as sent to PUT /params or `pnpm atom … --params`. Merge onto defaults, then parse Params. */
export const ParamsPatch = ParamsShape.partial();
export type ParamsPatch = z.infer<typeof ParamsPatch>;
