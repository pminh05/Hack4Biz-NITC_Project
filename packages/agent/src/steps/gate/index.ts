// Step 7. Gate "should the business borrow at all?", then the type of advice and the lead option.
// [ASM §2-Q4] [ASM §7-S3]
import type { Analysis, Atom, CaseData, Forecast, Gate, Params, RecoType } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import type { TracedEval } from '../feasibility/index.ts';
import { pct, vnd } from '../format.ts';
import { rankCase } from '../rank/index.ts';
import { num } from '../values.ts';

export type Decision = { type: RecoType; top: TracedEval | null };

// Gate [ASM §2-Q4]: structural loss, no repayment source, funding a loss order
export function gate(cf: Forecast, an: Analysis['an'], P: Params): Gate {
  const out: Gate = [];
  if (cf.need > 0 && an.gm < an.opexR - P.structuralPP && cf.need > cf.opex) {
    out.push({ k: 'Lỗ cơ cấu', ev: 'Biên gộp ' + pct(an.gm) + ' thấp hơn chi phí vận hành/doanh thu ' + pct(an.opexR) + ' quá ' +
      (P.structuralPP * 100).toString().replace('.', ',') + ' điểm %, nhu cầu ' + vnd(cf.need) + ' > 1 tháng chi phí ' + vnd(cf.opex) + '. Vay chỉ kéo dài khoản lỗ.' });
  }
  // [ASM §AppC-N4] cash must come back above zero within 26 weeks
  if (cf.need > 0 && !cf.returnsPositive) out.push({ k: 'Không có nguồn trả nợ', ev: 'Số dư không trở lại dương trong 26 tuần.' });
  if (cf.need > 0 && an.lossOrders.length) {
    out.push({ k: 'Vay để làm đơn lỗ', ev: an.lossOrders.map((o) => o.order_id + ' chi ' + vnd(num(o.chi_phi_thuc_hien_vnd)) + ' > giá trị ' + vnd(num(o.gia_tri_hop_dong_vnd))).join('; ') });
  }
  return out;
}

/** No need: none / none_thin. Gate hit: no_borrow. Else the first feasible option covering loanCover, then partialCover. */
export function decide(cf: Forecast, reasons: Gate, feasible: readonly TracedEval[], P: Params): Decision {
  if (cf.need === 0) return { type: cf.status === 'thin' ? 'none_thin' : 'none', top: null };
  if (reasons.length) return { type: 'no_borrow', top: null };
  const full = feasible.find((e) => e.cover >= P.loanCover);
  if (full) return { type: 'borrow', top: full };
  const part = feasible.find((e) => e.cover >= P.partialCover);
  return part ? { type: 'partial', top: part } : { type: 'not_eligible', top: null };
}

/** Steps up to 7 for one case, so this block runs on its own. */
export function gateCase(data: CaseData, P: Params) {
  const s = rankCase(data, P);
  const reasons = gate(s.cf, s.an, P);
  return { ...s, gate: reasons, ...decide(s.cf, reasons, s.feasible, P) };
}

export const atom: Atom<{ gate: Gate } & Decision> = {
  name: 'gate',
  run: ({ data, params }) => {
    const { gate, type, top } = gateCase(data, resolveParams(params));
    return { gate, type, top };
  },
};
