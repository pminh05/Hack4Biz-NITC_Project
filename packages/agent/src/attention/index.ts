// Block `attention`: the RM's "Mức cần chú ý" for one case. Named rules, the level is the most serious reason that
// holds, never a weighted sum, so each level traces to one row [ASM §6.4-P5]. Not a credit rating: the agent's
// output is not a credit appraisal conclusion [ASM §AppC-N12]. Pure, one case per call [ASM §Crit-Penalty].
// [ASM §AppC-N1] the bank flags a coming need from what it already sees; [ASM §AppC-N9] early warning.
import { byLang, type Analysis, type Attention, type AttentionLevel, type AttentionReason, type CaseRow, type Forecast, type Params, type ReasonKey, type TracedNumber } from '@biz/contracts';
import { dmy, pct, traced } from '../steps/index.ts';
import { many, toN } from '../steps/values.ts';

const RANK: Record<AttentionLevel, number> = { call: 0, watch: 1, ok: 2 };
/** Display order of the reasons inside one level: what to say first on the phone. */
const ORDER: readonly ReasonKey[] = ['soon', 'overdue', 'cic', 'loss', 'later', 'late', 'docs', 'far', 'thin'];

const T = byLang({
  en: {
    days: (n: number) => many(n, 'day'),
    week: (id: string, k: number | null) => `${id}, week ${k}`,
    soon: (first: string, evalDate: string, days: number, call: number, watch: number) =>
      `First day of the first week below zero ${first} − assessment date ${evalDate} = ${many(days, 'day')}; call now at ≤ ${many(call, 'day')}, watch at ≤ ${many(watch, 'day')}`,
    weeks: (n: number) => many(n, 'week'),
    allWeeks: (id: string, n: number) => `${id}, weeks 1–${n}`,
    thin: 'Weeks with the balance above zero but below the cash buffer',
    docs: (missing: number, total: number) => `Common documents missing: ${missing} of ${total}`,
    yes: 'Yes',
    overdue: 'Has overdue debt now',
    group: (cic: number) => `Group ${cic}`,
    cic: (cic: number) => `CIC debt group ${cic}, group 2 or higher`,
    loss: (gm: string, opexR: string) => `Gross margin ${gm} < operating costs/revenue ${opexR}: more borrowing only prolongs the loss`,
    orders: 'Orders that cost more to deliver than the contract is worth',
  },
  vi: {
    days: (n: number) => `${n} ngày`,
    week: (id: string, k: number | null) => `${id}, tuần ${k}`,
    soon: (first: string, evalDate: string, days: number, call: number, watch: number) =>
      `Ngày đầu tuần đầu tiên số dư âm ${first} − ngày đánh giá ${evalDate} = ${days} ngày; ` +
      `gọi ngay khi ≤ ${call} ngày, theo dõi khi ≤ ${watch} ngày (ĐỀ XUẤT)`,
    weeks: (n: number) => `${n} tuần`,
    allWeeks: (id: string, n: number) => `${id}, tuần 1–${n}`,
    thin: 'Số tuần số dư còn dương nhưng dưới mức nên giữ',
    docs: (missing: number, total: number) => `Giấy tờ chung còn thiếu: ${missing} trên ${total}`,
    yes: 'Có',
    overdue: 'Đang có nợ quá hạn',
    group: (cic: number) => `Nhóm ${cic}`,
    cic: (cic: number) => `Nhóm nợ CIC ${cic}, từ nhóm 2 trở lên`,
    loss: (gm: string, opexR: string) => `Biên gộp ${gm} < chi phí vận hành/doanh thu ${opexR}: vay thêm chỉ kéo dài khoản lỗ`,
    orders: 'Đơn hàng có chi phí thực hiện lớn hơn giá trị hợp đồng',
  },
});

export type AttentionInput = {
  c: Pick<CaseRow, 'sme_id'>;
  cf: Pick<Forecast, 'weeks' | 'firstNeg' | 'status' | 'thinWeeks'>;
  P: Pick<Params, 'evalDate' | 'callDays' | 'watchDays'>;
  /** Common documents on file: after consent only [ASM §6.4-P3]. */
  docs?: { have: number; total: number } | null;
  /** After a finished run: CIC, the books and the late-payment scenario were read. */
  run?: {
    an: Pick<Analysis['an'], 'cic' | 'overdue' | 'structural' | 'gm' | 'opexR' | 'lossOrders'>;
    late: { firstNeg: number | null; lower: TracedNumber } | null;
  } | null;
};

/** Days from the assessment date to the first day of the first week below zero; null when none in 26 weeks. */
export function daysToShortage(cf: AttentionInput['cf'], evalDate: string): number | null {
  const w = cf.firstNeg ? cf.weeks[cf.firstNeg - 1] : undefined;
  const a = toN(w?.start), b = toN(evalDate);
  return w && a != null && b != null ? Math.max(0, a - b) : null;
}

export function attention({ c, cf, P, docs, run }: AttentionInput): Attention {
  const id = c.sme_id, t = T();
  const out: AttentionReason[] = [];
  const add = (k: ReasonKey, level: AttentionLevel, n: TracedNumber | null) => out.push({ k, level, n });

  // Cash: the bank's own 26-week projection, read before any consent [ASM §AppA-RefCash].
  const days = daysToShortage(cf, P.evalDate);
  if (days != null) {
    const w = cf.weeks[cf.firstNeg! - 1]!;
    const n = traced(days, t.days(days), { table: 'weekly_cashflow_forecast', column: 'ngay_bat_dau', rows: t.week(id, cf.firstNeg) },
      t.soon(dmy(w.start), dmy(P.evalDate), days, P.callDays, P.watchDays));
    add(days <= P.callDays ? 'soon' : days <= P.watchDays ? 'later' : 'far', days <= P.callDays ? 'call' : days <= P.watchDays ? 'watch' : 'ok', n);
  } else if (cf.status === 'thin') {
    add('thin', 'ok', traced(cf.thinWeeks.length, t.weeks(cf.thinWeeks.length),
      { table: 'weekly_cashflow_forecast', column: 'thu_ky_vong_vnd, chi_ky_vong_vnd', rows: t.allWeeks(id, cf.weeks.length) }, t.thin));
  }

  // Documents: only once the customer agreed to share their file [ASM §6.4-P3] [ASM §AppC-N6].
  if (docs && docs.have < docs.total) {
    const missing = docs.total - docs.have;
    add('docs', 'watch', traced(missing, `${missing}/${docs.total}`, { table: 'credit_file_items', column: 'trang_thai', rows: id },
      t.docs(missing, docs.total)));
  }

  // CIC and the books: only after a full run [ASM §AppC-N7] [ASM §2-Q4].
  if (run) {
    const { an, late } = run;
    const caseCol = (column: string) => ({ table: 'working_capital_cases' as const, column, rows: id });
    if (an.overdue) add('overdue', 'call', traced(1, t.yes, caseCol('no_qua_han'), t.overdue));
    if (an.cic >= 2) add('cic', 'call', traced(an.cic, t.group(an.cic), caseCol('nhom_no_cic'), t.cic(an.cic)));
    if (an.structural) {
      add('loss', 'call', traced(an.gm, pct(an.gm), caseCol('loi_nhuan_gop_pct, chi_phi_van_hanh_tren_doanh_thu'),
        t.loss(pct(an.gm), pct(an.opexR))));
    } else if (an.lossOrders.length) {
      add('loss', 'call', traced(an.lossOrders.length, String(an.lossOrders.length),
        { table: 'sales_orders', column: 'chi_phi_thuc_hien_vnd, gia_tri_hop_dong_vnd', rows: an.lossOrders.map((o) => o.order_id).join(', ') },
        t.orders));
    }
    // Late payers bring the shortage forward, or make one appear [ASM §AppC-N9].
    if (late?.firstNeg != null && (cf.firstNeg == null || late.firstNeg < cf.firstNeg)) add('late', 'watch', late.lower);
  }

  out.sort((a, b) => RANK[a.level] - RANK[b.level] || ORDER.indexOf(a.k) - ORDER.indexOf(b.k));
  return { level: out[0]?.level ?? 'ok', reasons: out, full: !!run };
}

/** Statuses the RM must act on: a draft waiting for review [ASM §6.4-P1], or Bizziz still running. */
const WAITING = new Set(['pending', 'running', 'draft']);

/** Portfolio order: advice waiting for the RM first, then the most serious level, the earliest shortage, the larger need. */
export function byAttention<R extends { status: string; attention: Attention; shortFrom: string | null; need: number }>(a: R, b: R): number {
  return Number(WAITING.has(b.status)) - Number(WAITING.has(a.status))
    || RANK[a.attention.level] - RANK[b.attention.level]
    || (a.shortFrom ?? '9999').localeCompare(b.shortFrom ?? '9999')
    || b.need - a.need;
}
