// One-line input and output of each step, in the prototype's words (STEPS of ref/prototype/main_logic.js).
// Plain Vietnamese, already masked, no internal codes (no SME…, no T4, no §), so a screen may show them.
import { byLang, type CaseData, type CaseRow, type Eligibility, type Gate, type LlmCall, type RecoType } from '@biz/contracts';
import type { CaseContext, CaseMetrics, CashFlow, Cause, Decision, Ranked, Reco, TracedEval, VpbOption } from '../../steps/index.ts';
import { dm, dmy, gateLabel, many, outOfScope, pct, short } from '../../steps/index.ts';

export type Line = { input: string; output: string };

const T = byLang({
  en: {
    type: {
      borrow: 'Borrow', partial: 'Borrow part, cover the rest another way', not_eligible: 'Not eligible for this amount yet',
      no_borrow: "Don't borrow yet", none: 'No need to borrow', none_thin: 'No need to borrow, some weeks run low',
    } as Record<RecoType, string>,
    week: (from: string, to: string) => `week of ${from}–${to}`,
    none: 'none',
    vpbOnly: 'VPBank only',
    market: 'market',
    noLlm: 'none (LLM error)',
    template: (mock: boolean) => `code-written template${mock ? ' (mock)' : ''}`,
    analyzeIn: (ar: number, ap: number, so: number, months: number) => `${many(ar, 'receivable invoice')}, ${ap} payable, ${many(so, 'order')}, ${many(months, 'month')} of financials`,
    analyzeOut: (arOpen: number, late: number, apOpen: number, gm: string, opexR: string) =>
      `${many(arOpen, 'receivable')} open (${late} overdue), ${many(apOpen, 'payable')} open; gross margin ${gm}, operating costs ${opexR} of revenue`,
    low: (v: string, week: string) => `lowest ${v}, ${week}`,
    deficit: (from: string, low: string, deficit: string, buffer: string, need: string) =>
      `Below zero from the ${from}, ${low}; real shortfall ${deficit}, cash buffer ${buffer} counted apart; funding need ${need}`,
    noDeficit: (low: string, thin: number, buffer: string) => `No week below zero, ${low}; ${many(thin, 'week')} below the cash buffer of ${buffer}`,
    forecastIn: (b0: string, weeks: number) => `Available cash ${b0}, ${many(weeks, 'forecast week')}`,
    forecastOut: (body: string, causes: number, writer: string) => `${body}; ${many(causes, 'cause')} with evidence; explanation: ${writer}`,
    eligIn: (n: number, scope: string) => `${many(n, 'product')} in the catalogue, ${scope} scope`,
    eligOut: (shown: number, ok: number, out: number) => `${many(shown, 'product')} in scope: ${ok} eligible, ${out} excluded, each with its reason`,
    feasIn: (need: string, date: string) => `Need ${need}, cash needed by ${date}`,
    feasOut: (ok: number, of: number) => `${ok} feasible out of ${many(of, 'eligible product')}`,
    rankIn: (n: number) => many(n, 'eligible product'),
    rankOut: (ids: string) => `Top: ${ids}`,
    noOption: 'No feasible loan option',
    gateIn: (gm: string, opexR: string, loss: number) => `Gross margin ${gm}, operating costs ${opexR} of revenue, ${many(loss, 'loss-making order')}`,
    blocked: (keys: string) => `Blocked: ${keys}`,
    open: 'Not blocked',
    gateOut: (gate: string, type: string, top: string) => `${gate}; conclusion: ${type}${top}`,
    vpbScope: 'VPBank products only',
    noVpb: 'No VPBank option block needed',
    vpb: (id: string, ok: boolean) => `VPBank option: ${id}, ${ok ? 'eligible' : 'not eligible yet'}`,
    scopeIn: (scope: string) => `Scope: ${scope}`,
    recoOut: (type: string, top: string, missing: number, nonLoan: number, writer: string) =>
      `${type}${top}; ${many(missing, 'document')} missing; ${many(nonLoan, 'way')} without borrowing; draft: ${writer}`,
    wait: { input: 'Advice file sent to the VPBank RM', output: 'Waiting for the RM to review' },
  },
  vi: {
    type: {
      borrow: 'Nên vay', partial: 'Vay một phần, phần còn lại xoay cách khác', not_eligible: 'Chưa đủ điều kiện vay cho số tiền này',
      no_borrow: 'Chưa nên vay', none: 'Chưa cần vay', none_thin: 'Chưa cần vay, có tuần sát đáy',
    } as Record<RecoType, string>,
    week: (from: string, to: string) => `tuần ${from}–${to}`,
    none: 'không có',
    vpbOnly: 'chỉ VPBank',
    market: 'thị trường',
    noLlm: 'không có (LLM lỗi)',
    template: (mock: boolean) => `câu mẫu do code soạn${mock ? ' (mock)' : ''}`,
    analyzeIn: (ar: number, ap: number, so: number, months: number) => `${ar} hóa đơn phải thu, ${ap} phải trả, ${so} đơn hàng, ${months} tháng tài chính`,
    analyzeOut: (arOpen: number, late: number, apOpen: number, gm: string, opexR: string) =>
      `${arOpen} phải thu còn mở (${late} quá hạn), ${apOpen} phải trả còn mở; biên gộp ${gm}, chi phí vận hành ${opexR} doanh thu`,
    low: (v: string, week: string) => `thấp nhất ${v} ${week}`,
    deficit: (from: string, low: string, deficit: string, buffer: string, need: string) =>
      `Âm từ ${from}, ${low}; thiếu thật ${deficit}, mức nên giữ ${buffer} tính riêng; cần ${need}`,
    noDeficit: (low: string, thin: number, buffer: string) => `Không tuần nào âm, ${low}; ${thin} tuần dưới mức nên giữ ${buffer}`,
    forecastIn: (b0: string, weeks: number) => `Tiền khả dụng ${b0}, ${weeks} tuần dự báo`,
    forecastOut: (body: string, causes: number, writer: string) => `${body}; ${causes} nguyên nhân có bằng chứng; lời giải thích: ${writer}`,
    eligIn: (n: number, scope: string) => `${n} sản phẩm trong danh mục, phạm vi ${scope}`,
    eligOut: (shown: number, ok: number, out: number) => `${shown} sản phẩm trong phạm vi: ${ok} đủ điều kiện, ${out} bị loại, mỗi sản phẩm bị loại kèm lý do`,
    feasIn: (need: string, date: string) => `Nhu cầu ${need}, ngày cần tiền ${date}`,
    feasOut: (ok: number, of: number) => `${ok} khả thi trong ${of} sản phẩm đủ điều kiện`,
    rankIn: (n: number) => `${n} sản phẩm đủ điều kiện`,
    rankOut: (ids: string) => `Đứng đầu: ${ids}`,
    noOption: 'Không có phương án vay khả thi',
    gateIn: (gm: string, opexR: string, loss: number) => `Biên gộp ${gm}, chi phí vận hành ${opexR} doanh thu, ${loss} đơn hàng lỗ`,
    blocked: (keys: string) => 'Chặn: ' + keys,
    open: 'Không chặn',
    gateOut: (gate: string, type: string, top: string) => `${gate}; kết luận: ${type}${top}`,
    vpbScope: 'Chỉ xét sản phẩm VPBank',
    noVpb: 'Không cần khối phương án VPBank',
    vpb: (id: string, ok: boolean) => `Phương án VPBank: ${id}, ${ok ? 'đủ điều kiện' : 'chưa đủ điều kiện'}`,
    scopeIn: (scope: string) => `Phạm vi ${scope}`,
    recoOut: (type: string, top: string, missing: number, nonLoan: number, writer: string) =>
      `${type}${top}; ${missing} giấy tờ còn thiếu; ${nonLoan} cách không vay; bản nháp: ${writer}`,
    wait: { input: 'Hồ sơ tư vấn gửi chuyên viên VPBank', output: 'Chờ chuyên viên duyệt' },
  },
});

/** The advice type in words, in the language in force. */
export const typeLabel = (type: RecoType) => T().type[type];

const weekOf = (cf: CashFlow, k: number | null) => {
  const w = k ? cf.weeks[k - 1] : undefined;
  return w ? T().week(dm(w.start), dm(w.end)) : T().none;
};
const scopeOf = (c: CaseRow) => (c.pham_vi_tu_van === 'chi_vpbank' ? T().vpbOnly : T().market);
// [ASM §AppA-1] [ASM §5.1] products outside the advisory scope are not counted (the engine's one test).
export const inScope = (fails: Eligibility[number]['fails']) => !outOfScope({ fails });

/** Who wrote the sentence: the model, or the code-written template (mock mode, error, guard). */
export const writer = (call: LlmCall | null) =>
  !call ? T().noLlm : call.usedTemplate ? T().template(call.mode === 'mock') : `LLM ${call.model}`;

export function analyzeLine(d: CaseData, cx: CaseContext, an: CaseMetrics): Line {
  const late = cx.arOpen.filter((r) => r.trang_thai === 'qua_han').length;
  return {
    input: T().analyzeIn(cx.ar.length, cx.ap.length, cx.so.length, d.monthly.length),
    output: T().analyzeOut(cx.arOpen.length, late, cx.apOpen.length, pct(an.gm), pct(an.opexR)),
  };
}

export function forecastLine(cf: CashFlow, causes: Cause[], call: LlmCall | null): Line {
  const t = T();
  const low = t.low(short(cf.minB), weekOf(cf, cf.minWeek));
  const body = cf.status === 'deficit'
    ? t.deficit(weekOf(cf, cf.firstNeg), low, short(cf.deficit), short(cf.buffer), short(cf.need))
    : t.noDeficit(low, cf.thinWeeks.length, short(cf.buffer));
  return {
    input: t.forecastIn(short(cf.b0), cf.weeks.length),
    output: t.forecastOut(body, causes.length, writer(call)),
  };
}

export function eligibilityLine(c: CaseRow, d: CaseData, elig: Eligibility): Line {
  const shown = elig.filter((e) => inScope(e.fails));
  const ok = shown.filter((e) => e.eligible).length;
  return {
    input: T().eligIn(d.products.length, scopeOf(c)),
    output: T().eligOut(shown.length, ok, shown.length - ok),
  };
}

export function feasibilityLine(cf: CashFlow, evals: TracedEval[]): Line {
  const eligible = evals.filter((e) => e.eligible && inScope(e.fails));
  return {
    input: T().feasIn(short(cf.need), cf.critical ? dmy(cf.critical) : T().none),
    output: T().feasOut(eligible.filter((e) => e.feasible).length, eligible.length),
  };
}

export function rankLine(r: Ranked): Line {
  return {
    input: T().rankIn(r.eligible.length),
    output: r.feasible.length ? T().rankOut(r.feasible.slice(0, 3).map((e) => e.id).join(' > ')) : T().noOption,
  };
}

export function gateLine(an: CaseMetrics, gate: Gate, d: Decision): Line {
  const t = T();
  return {
    input: t.gateIn(pct(an.gm), pct(an.opexR), an.lossOrders.length),
    output: t.gateOut(gate.length ? t.blocked(gate.map((g) => gateLabel(g.k)).join(', ')) : t.open, t.type[d.type], d.top ? ', ' + d.top.id : ''),
  };
}

export function scopeLine(c: CaseRow, vpb: VpbOption): Line {
  const t = T();
  const out = c.pham_vi_tu_van === 'chi_vpbank' ? t.vpbScope : !vpb ? t.noVpb : t.vpb(vpb.e.id, vpb.status === 'eligible');
  return { input: t.scopeIn(scopeOf(c)), output: out };
}

export function recommendLine(reco: Reco, call: LlmCall | null): Line {
  const missing = reco.docs.filter((x) => !x.have).length;
  const top = reco.top ? `: ${reco.top.id}, ${short(reco.top.amount)}` : '';
  return {
    input: typeLabel(reco.type),
    output: T().recoOut(typeLabel(reco.type), top, missing, reco.nonLoan.length, writer(call)),
  };
}

/** Step 10 while the advice waits for the RM. */
export const reviewWait = (): Line => ({ ...T().wait });
