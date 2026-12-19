// Step 7. Gate "should the business borrow at all?", then the type of advice and the lead option.
// [ASM §2-Q4] [ASM §7-S3]
import { byLang, lang, type Analysis, type Atom, type CaseData, type Forecast, type Gate, type Params, type RecoType } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import type { TracedEval } from '../feasibility/index.ts';
import { pct, vnd } from '../format.ts';
import { rankCase } from '../rank/index.ts';
import { num } from '../values.ts';

export type Decision = { type: RecoType; top: TracedEval | null };

// Gate keys are identifiers (the LLM facts, the screens and the self-test compare them): Vietnamese in every
// language. GATE_EN names them where a key is shown as it is.
const GATE_EN: Record<string, string> = {
  'Lỗ cơ cấu': 'Structural loss', 'Không có nguồn trả nợ': 'No repayment source', 'Vay để làm đơn lỗ': 'Borrowing for a loss-making order',
};
/** A gate key in the language in force. */
export const gateLabel = (k: string) => (lang() === 'en' ? GATE_EN[k] ?? k : k);

const T = byLang({
  en: {
    loss: (gm: string, opexR: string, pp: number, need: string, opex: string) =>
      `Gross margin ${gm} is more than ${pp} percentage points below operating costs/revenue ${opexR}; the need of ${need} is more than one month of costs (${opex}). Borrowing only prolongs the loss.`,
    noRepay: 'The balance does not return above zero within 26 weeks.',
    order: (id: string, cost: string, value: string) => `Order ${id} costs ${cost} to deliver but brings in only ${value}`,
  },
  vi: {
    loss: (gm: string, opexR: string, pp: number, need: string, opex: string) => 'Biên gộp ' + gm + ' thấp hơn chi phí vận hành/doanh thu ' + opexR + ' quá ' +
      pp.toString().replace('.', ',') + ' điểm %, nhu cầu ' + need + ' > 1 tháng chi phí ' + opex + '. Vay chỉ kéo dài khoản lỗ.',
    noRepay: 'Số dư không trở lại dương trong 26 tuần.',
    order: (id: string, cost: string, value: string) => id + ' chi ' + cost + ' > giá trị ' + value,
  },
});

// Gate [ASM §2-Q4]: structural loss, no repayment source, funding a loss order
export function gate(cf: Forecast, an: Analysis['an'], P: Params): Gate {
  const out: Gate = [], t = T();
  if (cf.need > 0 && an.gm < an.opexR - P.structuralPP && cf.need > cf.opex) {
    out.push({ k: 'Lỗ cơ cấu', ev: t.loss(pct(an.gm), pct(an.opexR), P.structuralPP * 100, vnd(cf.need), vnd(cf.opex)) });
  }
  // [ASM §AppC-N4] cash must come back above zero within 26 weeks
  if (cf.need > 0 && !cf.returnsPositive) out.push({ k: 'Không có nguồn trả nợ', ev: t.noRepay });
  if (cf.need > 0 && an.lossOrders.length) {
    out.push({ k: 'Vay để làm đơn lỗ', ev: an.lossOrders.map((o) => t.order(o.order_id, vnd(num(o.chi_phi_thuc_hien_vnd)), vnd(num(o.gia_tri_hop_dong_vnd)))).join('; ') });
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
