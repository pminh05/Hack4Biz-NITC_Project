// One-line input and output of each step, in the prototype's words (STEPS of ref/prototype/main_logic.js).
// Plain Vietnamese, already masked, no internal codes (no SME…, no T4, no §), so a screen may show them.
import type { CaseData, CaseRow, Eligibility, Gate, LlmCall, RecoType } from '@biz/contracts';
import type { CaseContext, CaseMetrics, CashFlow, Cause, Decision, Ranked, Reco, TracedEval, VpbOption } from '../../steps/index.ts';
import { dm, dmy, pct, short } from '../../steps/index.ts';

export type Line = { input: string; output: string };

export const TYPE_LABEL: Record<RecoType, string> = {
  borrow: 'Nên vay', partial: 'Vay một phần, phần còn lại xoay cách khác', not_eligible: 'Chưa đủ điều kiện vay cho số tiền này',
  no_borrow: 'Chưa nên vay', none: 'Chưa cần vay', none_thin: 'Chưa cần vay, có tuần sát đáy',
};

const weekOf = (cf: CashFlow, k: number | null) => {
  const w = k ? cf.weeks[k - 1] : undefined;
  return w ? `tuần ${dm(w.start)}–${dm(w.end)}` : 'không có';
};
const scopeOf = (c: CaseRow) => (c.pham_vi_tu_van === 'chi_vpbank' ? 'chỉ VPBank' : 'thị trường');
// [ASM §AppA-1] [ASM §5.1] products outside the advisory scope are not counted.
export const inScope = (fails: { code: string; text: string }[]) => !fails.some((f) => f.code === '§AppA-1' && f.text.includes('phạm vi'));

/** Who wrote the sentence: the model, or the code-written template (mock mode, error, guard). */
export const writer = (call: LlmCall | null) =>
  !call ? 'không có (LLM lỗi)' : call.usedTemplate ? `câu mẫu do code soạn${call.mode === 'mock' ? ' (mock)' : ''}` : `LLM ${call.model}`;

export function analyzeLine(d: CaseData, cx: CaseContext, an: CaseMetrics): Line {
  const late = cx.arOpen.filter((r) => r.trang_thai === 'qua_han').length;
  return {
    input: `${cx.ar.length} hóa đơn phải thu, ${cx.ap.length} phải trả, ${cx.so.length} đơn hàng, ${d.monthly.length} tháng tài chính`,
    output: `${cx.arOpen.length} phải thu còn mở (${late} quá hạn), ${cx.apOpen.length} phải trả còn mở; biên gộp ${pct(an.gm)}, chi phí vận hành ${pct(an.opexR)} doanh thu`,
  };
}

export function forecastLine(cf: CashFlow, causes: Cause[], call: LlmCall | null): Line {
  const low = `thấp nhất ${short(cf.minB)} ${weekOf(cf, cf.minWeek)}`;
  const body = cf.status === 'deficit'
    ? `Âm từ ${weekOf(cf, cf.firstNeg)}, ${low}; thiếu thật ${short(cf.deficit)}, mức nên giữ ${short(cf.buffer)} tính riêng; cần ${short(cf.need)}`
    : `Không tuần nào âm, ${low}; ${cf.thinWeeks.length} tuần dưới mức nên giữ ${short(cf.buffer)}`;
  return {
    input: `Tiền khả dụng ${short(cf.b0)}, ${cf.weeks.length} tuần dự báo`,
    output: `${body}; ${causes.length} nguyên nhân có bằng chứng; lời giải thích: ${writer(call)}`,
  };
}

export function eligibilityLine(c: CaseRow, d: CaseData, elig: Eligibility): Line {
  const shown = elig.filter((e) => inScope(e.fails));
  const ok = shown.filter((e) => e.eligible).length;
  return {
    input: `${d.products.length} sản phẩm trong danh mục, phạm vi ${scopeOf(c)}`,
    output: `${shown.length} sản phẩm trong phạm vi: ${ok} đủ điều kiện, ${shown.length - ok} bị loại, mỗi sản phẩm bị loại kèm lý do`,
  };
}

export function feasibilityLine(cf: CashFlow, evals: TracedEval[]): Line {
  const eligible = evals.filter((e) => e.eligible && inScope(e.fails));
  return {
    input: `Nhu cầu ${short(cf.need)}, ngày cần tiền ${cf.critical ? dmy(cf.critical) : 'không có'}`,
    output: `${eligible.filter((e) => e.feasible).length} khả thi trong ${eligible.length} sản phẩm đủ điều kiện`,
  };
}

export function rankLine(r: Ranked): Line {
  return {
    input: `${r.eligible.length} sản phẩm đủ điều kiện`,
    output: r.feasible.length ? `Đứng đầu: ${r.feasible.slice(0, 3).map((e) => e.id).join(' > ')}` : 'Không có phương án vay khả thi',
  };
}

export function gateLine(an: CaseMetrics, gate: Gate, d: Decision): Line {
  return {
    input: `Biên gộp ${pct(an.gm)}, chi phí vận hành ${pct(an.opexR)} doanh thu, ${an.lossOrders.length} đơn hàng lỗ`,
    output: `${gate.length ? 'Chặn: ' + gate.map((g) => g.k).join(', ') : 'Không chặn'}; kết luận: ${TYPE_LABEL[d.type]}${d.top ? ', ' + d.top.id : ''}`,
  };
}

export function scopeLine(c: CaseRow, vpb: VpbOption): Line {
  const out = c.pham_vi_tu_van === 'chi_vpbank' ? 'Chỉ xét sản phẩm VPBank'
    : !vpb ? 'Không cần khối phương án VPBank'
      : `Phương án VPBank: ${vpb.e.id}, ${vpb.status === 'eligible' ? 'đủ điều kiện' : 'chưa đủ điều kiện'}`;
  return { input: `Phạm vi ${scopeOf(c)}`, output: out };
}

export function recommendLine(reco: Reco, call: LlmCall | null): Line {
  const missing = reco.docs.filter((x) => !x.have).length;
  const top = reco.top ? `: ${reco.top.id}, ${short(reco.top.amount)}` : '';
  return {
    input: TYPE_LABEL[reco.type],
    output: `${TYPE_LABEL[reco.type]}${top}; ${missing} giấy tờ còn thiếu; ${reco.nonLoan.length} cách không vay; bản nháp: ${writer(call)}`,
  };
}

export const REVIEW_WAIT: Line = { input: 'Hồ sơ tư vấn gửi chuyên viên VPBank', output: 'Chờ chuyên viên duyệt' };
