// ĐỀ XUẤT parameters of the method, in one place [ASM §5.3]. Values are DEFAULTS of ref/prototype/engine_body.js;
// options and sources: docs/3. AGENT_REQUIREMENT.md section 9. Ranges and checks: Params in @biz/contracts.
import { ATTENTION_DAYS, Params, type ParamsPatch } from '@biz/contracts';

export const DEFAULTS: Params = {
  // Day 0 for disbursement (A-08): the dataset assessment date ngay_danh_gia. Team. [ASM §9]
  evalDate: '2026-12-03',
  // Submission date typed by the user; '' counts from evalDate (A-08). Team. [ASM §9]
  submitDate: '',
  // Buffer = max(bufferDays/30 × monthly opex, bufferMin), kept apart from the deficit. recommendation-logic. [ASM §6.2-Forecast]
  bufferDays: 14,
  // Buffer floor, 30 tr. recommendation-logic. [ASM §6.2-Forecast]
  bufferMin: 30_000_000,
  // Smallest amount worth offering, 50 tr. recommendation-logic. [ASM §6.2-Evaluate]
  minAmount: 50_000_000,
  // Cover of the need from which the advice is "borrow". recommendation-logic. [ASM §6.2-Recommend]
  loanCover: 0.7,
  // Cover from which the advice is "partial" plus non-loan options; below it, not eligible. recommendation-logic. [ASM §6.2-Recommend]
  partialCover: 0.45,
  // Structural-loss gate: gross margin below opex/revenue by more than 0.5 pp. recommendation-logic. [ASM §2-Q4]
  structuralPP: 0.005,
  // Rate for the cost estimate: 'cic' interpolates in the min–max band, 'max' takes the ceiling. recommendation-logic / team. [ASM §6.2-Evaluate]
  rateMode: 'cic',
  // Position in the rate band for CIC group 1..5. recommendation-logic. [ASM §6.2-Evaluate]
  cicFactor: [0.15, 0.55, 0.85, 1, 1],
  // Added to the CIC factor when the business is under 3 years old. Team. [ASM §6.2-Evaluate]
  youngBonus: 0.1,
  // 'strict': days of use within the max tenor; 'soft': penalty past 1.25×, out past 1.5×. recommendation-logic. [ASM §6.2-Evaluate]
  tenorRule: 'strict',
  // P-VPB-REV cap when it rests on CIC and revenue only (unsecured), instead of 8 tỷ. recommendation-logic. [ASM §AppA-10]
  revUnsecuredCap: 2_000_000_000,
  // Floor on days of use of a loan. recommendation-logic. [ASM §AppC-N4]
  minUseDays: 7,
  // Marketplace settles pending revenue in this many days (ASSUMPTION). Team. [ASM §AppA-9]
  marketplaceDays: 30,
  // RM attention: cash runs out within 7 days = "Cần gọi ngay": only a file sent this week arrives in time, and 18 of
  // the 25 products of financing_products pay out in 7 days or less (so_ngay_giai_ngan). 21 days was tried first:
  // 330 of the 350 VPBank customers run short within it, so it told the RM nothing. Team. [ASM §AppC-N1] [ASM §AppC-N9]
  callDays: ATTENTION_DAYS.callDays,
  // Within 90 days (one quarter) = "Theo dõi"; later, or never in 26 weeks, = "Ổn". Team. [ASM §AppC-N1]
  watchDays: ATTENTION_DAYS.watchDays,
  // Score weights: cover, cost, on time, tenor. recommendation-logic, re-split by the team. [ASM §6.2-Evaluate]
  w: { cover: 0.34, cost: 0.36, time: 0.16, tenor: 0.14 },
  // Weights when cash is needed within 4 days and the owner cannot bridge any day. Team. [ASM §6.2-Evaluate]
  wUrgent: { cover: 0.3, cost: 0.16, time: 0.4, tenor: 0.14 },
};

/** DEFAULTS with a patch on top (null and undefined keep the default), checked by Params. Throws ZodError when out of range. */
export function resolveParams(patch: ParamsPatch = {}): Params {
  const set = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined && v !== null));
  return Params.parse({ ...structuredClone(DEFAULTS), ...set });
}
