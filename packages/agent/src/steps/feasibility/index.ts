// Step 5. Feasibility for this need: on time for the critical date, tenor long enough, fundable amount, cost.
// [ASM §6.2-Evaluate] [ASM §5.3]
import type { Atom, CaseData, CaseRow, Eligibility, Fail, Forecast, Params, ProductEval, ProductRow, TracedNumber } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import { analyzeCase, type CaseContext } from '../analyze/index.ts';
import { appA, eligibility } from '../eligibility/index.ts';
import { dmy, pct, short, vnd } from '../format.ts';
import { traced, type From } from '../traced.ts';
import { day, num, toD, toN } from '../values.ts';
import { capOf, rateOf, sourceOf } from './source.ts';

export type EvalTraced = Record<'amount' | 'interest' | 'fee' | 'cost' | 'repayDate', TracedNumber>;
export type TracedEval = ProductEval & { traced: EvalTraced };

export function evalProduct(c: CaseRow, p: ProductRow, fails: Fail[], cf: Forecast, ctx: CaseContext, P: Params): TracedEval {
  const eligible = fails.length === 0;
  const startN = day(P.submitDate || P.evalDate);
  const { src, repayFrom } = sourceOf(c, p, ctx, cf, P, startN);
  // Kịp ngày chi trọng yếu: disbursement no later than ngay_chi_trong_yeu + so_ngay_co_the_tu_xoay
  const disbN = startN + num(p.so_ngay_giai_ngan);
  const selfDays = num(c.so_ngay_co_the_tu_xoay);
  const deadlineN = cf.critical ? day(cf.critical) + selfDays : null;
  const onTime = deadlineN == null ? true : disbN <= deadlineN;
  const latestSubmit = deadlineN == null ? '' : toD(deadlineN - num(p.so_ngay_giai_ngan));
  // Kỳ hạn: days from disbursement to the named repayment, within the product's max tenor
  const repayN = src.repay ? toN(src.repay.date) : null;
  const useDays = repayN == null ? null : Math.max(P.minUseDays, repayN - disbN);
  const tenor = num(p.ky_han_toi_da_ngay);
  let tenorOk = useDays != null && useDays <= tenor;
  let tenorPenalty = 0;
  if (P.tenorRule === 'soft' && useDays != null) { tenorOk = useDays <= 1.5 * tenor; if (useDays > 1.25 * tenor) tenorPenalty = 25; }
  // Số tiền tài trợ được = min(need, product cap, source value × advance rate); a source is funded once
  const { cap, capSrc } = capOf(c, p, P);
  const adv = num(p.ty_le_ung_truoc);
  const srcCap = src.value === Infinity ? Infinity : Math.floor(src.value * adv);
  const amount = cf.need > 0 ? Math.floor(Math.min(cf.need, cap || Infinity, srcCap) / 1e6) * 1e6 : 0;
  const cover = cf.need > 0 ? amount / cf.need : 0;
  const amountOk = amount >= P.minAmount;
  // Cost = interest (amount × rate × days / 365) + fee (amount × fee rate)
  const r = rateOf(c, p, P);
  const fee = num(p.phi_khoan_vay_pct);
  const interest = useDays == null ? null : Math.round(amount * r.rate * useDays / 365);
  const feeAmt = Math.round(amount * fee);
  const cost = interest == null ? null : interest + feeAmt;
  // Score with ĐỀ XUẤT weights; urgent weights when cash is needed within 4 days and the owner cannot bridge
  const urgent = !!cf.critical && day(cf.critical) - startN <= 4 && selfDays === 0;
  const W = urgent ? P.wUrgent : P.w;
  const costScore = amount > 0 && cost != null ? Math.max(0, Math.min(1, (0.1 - cost / amount) / 0.1)) : 0;
  const timeScore = onTime ? 1 : 0.15;
  const tenorScore = useDays != null && useDays <= tenor ? 1 : tenorOk ? 0.5 : 0;
  const score = Math.round((100 * (W.cover * Math.min(1, cover) + W.cost * costScore + W.time * timeScore + W.tenor * tenorScore) - tenorPenalty) * 10) / 10;
  // [ASM §6.2-Recommend] "eligible but not feasible" says what would make it feasible
  const why: string[] = [];
  if (eligible && cf.need > 0) {
    if (!src.repay) why.push('Không gọi tên được nguồn trả nợ');
    if (!onTime) why.push('Giải ngân ' + dmy(toD(disbN)) + ' muộn hơn hạn ' + dmy(toD(deadlineN)) + '; kịp nếu nộp trước ' + dmy(latestSubmit));
    if (useDays != null && !tenorOk) why.push('Cần dùng vốn ' + useDays + ' ngày, vượt kỳ hạn ' + tenor + ' ngày');
    if (!amountOk) why.push('Số tiền tài trợ được ' + Math.round(amount / 1e6) + ' tr, dưới mức tối thiểu ' + P.minAmount / 1e6 + ' tr');
  }
  const feasible = eligible && cf.need > 0 && why.length === 0;
  const e: ProductEval = {
    id: p.ma_san_pham, name: p.ten_san_pham, provider: p.nha_cung_cap, group: p.nhom, isVPB: p.nha_cung_cap === 'VPBank',
    eligible, fails, feasible, why, src, disb: toD(disbN), onTime, latestSubmit, useDays, tenor, tenorOk,
    cap, capSrc, adv, srcCap, amount, cover, rate: r.rate, rateBasis: r.basis, rateHow: r.how, fee, interest, feeAmt, cost,
    speed: num(p.so_ngay_giai_ngan), collateral: p.yeu_cau_tsbd, score, urgent, weights: W,
  };
  return { ...e, traced: evalTraced(c, e, cf, repayFrom) };
}

const NO_DAYS = 'Không tính được: chưa có nguồn trả nợ để biết số ngày dùng vốn';

// [ASM §6.4-P5] amount, interest, fee, total cost and the day the repayment cash comes in.
function evalTraced(c: CaseRow, e: ProductEval, cf: Forecast, repayFrom: From | null): EvalTraced {
  const product = (column: string): From => ({ table: 'financing_products', column, rows: e.id });
  const rateFrom: From = e.rateBasis === 'theo_han_muc_da_cap'
    ? { table: 'working_capital_cases', column: 'lai_suat_han_muc_hien_huu', rows: c.sme_id }
    : product('lai_suat_nam_toi_thieu, lai_suat_nam_toi_da');
  const repay = e.src.repay;
  return {
    amount: traced(e.amount, e.amount ? short(e.amount) : '—', product('han_muc_toi_da_vnd, ty_le_ung_truoc'),
      'min(nhu cầu ' + vnd(cf.need) + '; trần ' + (e.cap ? vnd(e.cap) : 'không') + ' (' + e.capSrc + '); nguồn ' +
      (e.src.value === Infinity ? 'tín chấp' : vnd(e.src.value)) + ' × ' + e.adv + ' (' + e.src.vSrc + ')), làm tròn xuống triệu = ' +
      vnd(e.amount) + ' · phủ ' + Math.round(e.cover * 100) + '%'),
    interest: traced(e.interest, e.interest == null ? 'N/A' : short(e.interest), rateFrom, e.interest == null ? NO_DAYS
      : 'Số tiền ' + vnd(e.amount) + ' × ' + pct(e.rate) + '/năm × ' + e.useDays + '/365 = ' + vnd(e.interest) + ' (' + e.rateHow + ')'),
    fee: traced(e.feeAmt, short(e.feeAmt), product('phi_khoan_vay_pct'), 'Số tiền ' + vnd(e.amount) + ' × ' + pct(e.fee) + ' = ' + vnd(e.feeAmt)),
    cost: traced(e.cost, e.cost == null ? 'N/A' : short(e.cost), product('lai_suat_nam_toi_thieu, lai_suat_nam_toi_da, phi_khoan_vay_pct'),
      e.cost == null ? NO_DAYS : 'Lãi ' + vnd(e.interest) + ' + phí ' + vnd(e.feeAmt) + ' = ' + vnd(e.cost)),
    repayDate: repay && repayFrom
      ? traced(repay.date || null, dmy(repay.date), repayFrom, repay.name + ' (' + repay.src + '); ngày thu dùng để tính số ngày dùng vốn')
      : traced(null, 'Chưa gọi tên được', { table: 'weekly_cashflow_forecast', column: 'thu_ky_vong_vnd, chi_ky_vong_vnd', rows: c.sme_id + ', tuần 1–' + cf.weeks.length },
        'Không có khoản thu gọi tên được trả khoản vay trong kỳ hạn'),
  };
}

/** Every product of the catalogue, with the failing conditions of step 4 (recomputed when not given). */
export function feasibility(data: CaseData, cf: Forecast, ctx: CaseContext, elig: Eligibility, P: Params): TracedEval[] {
  const c = data.case;
  return data.products.map((p) => {
    const fails = elig.find((x) => x.id === p.ma_san_pham)?.fails ?? appA(c, p);
    return evalProduct(c, p, fails, cf, ctx, P);
  });
}

/** Steps up to 5 for one case, so this block runs on its own. */
export function feasibilityCase(data: CaseData, P: Params) {
  const s = analyzeCase(data, P);
  const elig = eligibility(s.c, data.products);
  return { ...s, elig, evals: feasibility(data, s.cf, s.ctx, elig, P) };
}

export const atom: Atom<TracedEval[]> = {
  name: 'feasibility',
  run: ({ data, params }) => feasibilityCase(data, resolveParams(params)).evals,
};
