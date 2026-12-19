// Step 5. Feasibility for this need: on time for the critical date, tenor long enough, fundable amount, cost.
// [ASM §6.2-Evaluate] [ASM §5.3]
import { byLang, nameOf, type Atom, type CaseData, type CaseRow, type Eligibility, type Fail, type Forecast, type Params, type ProductEval, type ProductRow, type TracedNumber } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import { analyzeCase, type CaseContext } from '../analyze/index.ts';
import { appA, eligibility } from '../eligibility/index.ts';
import { dmy, pct, short, vnd } from '../format.ts';
import { traced, type From } from '../traced.ts';
import { day, many, num, toD, toN } from '../values.ts';
import { capOf, rateOf, sourceOf } from './source.ts';

export type EvalTraced = Record<'amount' | 'interest' | 'fee' | 'cost' | 'repayDate', TracedNumber>;
export type TracedEval = ProductEval & { traced: EvalTraced };

const T = byLang({
  en: {
    noRepay: 'No repayment source can be named',
    late: (disb: string, due: string, by: string) => `Funds arrive ${disb}, after the deadline of ${due}; in time if the file is submitted by ${by}`,
    tenor: (days: number, tenor: number) => `Needs the funds for ${many(days, 'day')}, longer than the ${tenor}-day term`,
    small: (amount: number, min: number) => `Fundable amount ${amount ? short(amount) : vnd(0)}, below the minimum of ${short(min)}`,
    noDays: 'Cannot be worked out: no repayment source to count the days the funds are used',
    amount: (need: string, cap: string, capSrc: string, src: string, adv: number, vSrc: string, amount: string, cover: number) =>
      `min(need ${need}; cap ${cap} (${capSrc}); source ${src} × ${adv} (${vSrc})), rounded down to the million = ${amount} · covers ${cover}%`,
    none: 'none',
    unsecured: 'unsecured',
    interest: (amount: string, rate: string, days: number | null, interest: string, how: string) => `Amount ${amount} × ${rate}/year × ${days}/365 = ${interest} (${how})`,
    fee: (amount: string, fee: string, feeAmt: string) => `Amount ${amount} × ${fee} = ${feeAmt}`,
    cost: (interest: string, fee: string, cost: string) => `Interest ${interest} + fee ${fee} = ${cost}`,
    repay: (name: string, src: string) => `${name} (${src}); the day this cash comes in sets the days the funds are used`,
    unnamed: 'Not named yet',
    weeks: (id: string, n: number) => `${id}, weeks 1–${n}`,
    noInflow: 'No named inflow repays the loan within its term',
  },
  vi: {
    noRepay: 'Không gọi tên được nguồn trả nợ',
    late: (disb: string, due: string, by: string) => 'Giải ngân ' + disb + ' muộn hơn hạn ' + due + '; kịp nếu nộp trước ' + by,
    tenor: (days: number, tenor: number) => 'Cần dùng vốn ' + days + ' ngày, vượt kỳ hạn ' + tenor + ' ngày',
    small: (amount: number, min: number) => 'Số tiền tài trợ được ' + Math.round(amount / 1e6) + ' tr, dưới mức tối thiểu ' + min / 1e6 + ' tr',
    noDays: 'Không tính được: chưa có nguồn trả nợ để biết số ngày dùng vốn',
    amount: (need: string, cap: string, capSrc: string, src: string, adv: number, vSrc: string, amount: string, cover: number) =>
      'min(nhu cầu ' + need + '; trần ' + cap + ' (' + capSrc + '); nguồn ' + src + ' × ' + adv + ' (' + vSrc + ')), làm tròn xuống triệu = ' + amount + ' · phủ ' + cover + '%',
    none: 'không',
    unsecured: 'tín chấp',
    interest: (amount: string, rate: string, days: number | null, interest: string, how: string) => 'Số tiền ' + amount + ' × ' + rate + '/năm × ' + days + '/365 = ' + interest + ' (' + how + ')',
    fee: (amount: string, fee: string, feeAmt: string) => 'Số tiền ' + amount + ' × ' + fee + ' = ' + feeAmt,
    cost: (interest: string, fee: string, cost: string) => 'Lãi ' + interest + ' + phí ' + fee + ' = ' + cost,
    repay: (name: string, src: string) => name + ' (' + src + '); ngày thu dùng để tính số ngày dùng vốn',
    unnamed: 'Chưa gọi tên được',
    weeks: (id: string, n: number) => id + ', tuần 1–' + n,
    noInflow: 'Không có khoản thu gọi tên được trả khoản vay trong kỳ hạn',
  },
});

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
  const why: string[] = [], t = T();
  if (eligible && cf.need > 0) {
    if (!src.repay) why.push(t.noRepay);
    if (!onTime) why.push(t.late(dmy(toD(disbN)), dmy(toD(deadlineN)), dmy(latestSubmit)));
    if (useDays != null && !tenorOk) why.push(t.tenor(useDays, tenor));
    if (!amountOk) why.push(t.small(amount, P.minAmount));
  }
  const feasible = eligible && cf.need > 0 && why.length === 0;
  const e: ProductEval = {
    id: p.ma_san_pham, name: nameOf('product', p.ma_san_pham, p.ten_san_pham), provider: nameOf('provider', p.nha_cung_cap), group: p.nhom, isVPB: p.nha_cung_cap === 'VPBank',
    eligible, fails, feasible, why, src, disb: toD(disbN), onTime, latestSubmit, useDays, tenor, tenorOk,
    cap, capSrc, adv, srcCap, amount, cover, rate: r.rate, rateBasis: r.basis, rateHow: r.how, fee, interest, feeAmt, cost,
    speed: num(p.so_ngay_giai_ngan), collateral: p.yeu_cau_tsbd, score, urgent, weights: W,
  };
  return { ...e, traced: evalTraced(c, e, cf, repayFrom) };
}

// [ASM §6.4-P5] amount, interest, fee, total cost and the day the repayment cash comes in.
function evalTraced(c: CaseRow, e: ProductEval, cf: Forecast, repayFrom: From | null): EvalTraced {
  const product = (column: string): From => ({ table: 'financing_products', column, rows: e.id });
  const rateFrom: From = e.rateBasis === 'theo_han_muc_da_cap'
    ? { table: 'working_capital_cases', column: 'lai_suat_han_muc_hien_huu', rows: c.sme_id }
    : product('lai_suat_nam_toi_thieu, lai_suat_nam_toi_da');
  const repay = e.src.repay, t = T();
  return {
    amount: traced(e.amount, e.amount ? short(e.amount) : '—', product('han_muc_toi_da_vnd, ty_le_ung_truoc'),
      t.amount(vnd(cf.need), e.cap ? vnd(e.cap) : t.none, e.capSrc, e.src.value === Infinity ? t.unsecured : vnd(e.src.value), e.adv, e.src.vSrc,
        vnd(e.amount), Math.round(e.cover * 100))),
    interest: traced(e.interest, e.interest == null ? 'N/A' : short(e.interest), rateFrom, e.interest == null ? t.noDays
      : t.interest(vnd(e.amount), pct(e.rate), e.useDays, vnd(e.interest), e.rateHow)),
    fee: traced(e.feeAmt, short(e.feeAmt), product('phi_khoan_vay_pct'), t.fee(vnd(e.amount), pct(e.fee), vnd(e.feeAmt))),
    cost: traced(e.cost, e.cost == null ? 'N/A' : short(e.cost), product('lai_suat_nam_toi_thieu, lai_suat_nam_toi_da, phi_khoan_vay_pct'),
      e.cost == null ? t.noDays : t.cost(vnd(e.interest), vnd(e.feeAmt), vnd(e.cost))),
    repayDate: repay && repayFrom
      ? traced(repay.date || null, dmy(repay.date), repayFrom, t.repay(repay.name, repay.src))
      : traced(null, t.unnamed, { table: 'weekly_cashflow_forecast', column: 'thu_ky_vong_vnd, chi_ky_vong_vnd', rows: t.weeks(c.sme_id, cf.weeks.length) },
        t.noInflow),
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
