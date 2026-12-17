// Block `attention`: the RM's "Mức cần chú ý" for one case. Named rules, the level is the most serious reason that
// holds, never a weighted sum, so each level traces to one row [ASM §6.4-P5]. Not a credit rating: the agent's
// output is not a credit appraisal conclusion [ASM §AppC-N12]. Pure, one case per call [ASM §Crit-Penalty].
// [ASM §AppC-N1] the bank flags a coming need from what it already sees; [ASM §AppC-N9] early warning.
import type { Analysis, Attention, AttentionLevel, AttentionReason, CaseRow, Forecast, Params, ReasonKey, TracedNumber } from '@biz/contracts';
import { dmy, pct, traced } from '../steps/index.ts';
import { toN } from '../steps/values.ts';

const RANK: Record<AttentionLevel, number> = { call: 0, watch: 1, ok: 2 };
/** Display order of the reasons inside one level: what to say first on the phone. */
const ORDER: readonly ReasonKey[] = ['soon', 'overdue', 'cic', 'loss', 'later', 'late', 'docs', 'far', 'thin'];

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
  const id = c.sme_id;
  const out: AttentionReason[] = [];
  const add = (k: ReasonKey, level: AttentionLevel, n: TracedNumber | null) => out.push({ k, level, n });

  // Cash: the bank's own 26-week projection, read before any consent [ASM §AppA-RefCash].
  const days = daysToShortage(cf, P.evalDate);
  if (days != null) {
    const w = cf.weeks[cf.firstNeg! - 1]!;
    const n = traced(days, `${days} ngày`, { table: 'weekly_cashflow_forecast', column: 'ngay_bat_dau', rows: `${id}, tuần ${cf.firstNeg}` },
      `Ngày đầu tuần đầu tiên số dư âm ${dmy(w.start)} − ngày đánh giá ${dmy(P.evalDate)} = ${days} ngày; ` +
      `gọi ngay khi ≤ ${P.callDays} ngày, theo dõi khi ≤ ${P.watchDays} ngày (ĐỀ XUẤT)`);
    add(days <= P.callDays ? 'soon' : days <= P.watchDays ? 'later' : 'far', days <= P.callDays ? 'call' : days <= P.watchDays ? 'watch' : 'ok', n);
  } else if (cf.status === 'thin') {
    add('thin', 'ok', traced(cf.thinWeeks.length, `${cf.thinWeeks.length} tuần`,
      { table: 'weekly_cashflow_forecast', column: 'thu_ky_vong_vnd, chi_ky_vong_vnd', rows: `${id}, tuần 1–${cf.weeks.length}` },
      'Số tuần số dư còn dương nhưng dưới mức nên giữ'));
  }

  // Documents: only once the customer agreed to share their file [ASM §6.4-P3] [ASM §AppC-N6].
  if (docs && docs.have < docs.total) {
    const missing = docs.total - docs.have;
    add('docs', 'watch', traced(missing, `${missing}/${docs.total}`, { table: 'credit_file_items', column: 'trang_thai', rows: id },
      `Giấy tờ chung còn thiếu: ${missing} trên ${docs.total}`));
  }

  // CIC and the books: only after a full run [ASM §AppC-N7] [ASM §2-Q4].
  if (run) {
    const { an, late } = run;
    const caseCol = (column: string) => ({ table: 'working_capital_cases' as const, column, rows: id });
    if (an.overdue) add('overdue', 'call', traced(1, 'Có', caseCol('no_qua_han'), 'Đang có nợ quá hạn'));
    if (an.cic >= 2) add('cic', 'call', traced(an.cic, `Nhóm ${an.cic}`, caseCol('nhom_no_cic'), `Nhóm nợ CIC ${an.cic}, từ nhóm 2 trở lên`));
    if (an.structural) {
      add('loss', 'call', traced(an.gm, pct(an.gm), caseCol('loi_nhuan_gop_pct, chi_phi_van_hanh_tren_doanh_thu'),
        `Biên gộp ${pct(an.gm)} < chi phí vận hành/doanh thu ${pct(an.opexR)}: vay thêm chỉ kéo dài khoản lỗ`));
    } else if (an.lossOrders.length) {
      add('loss', 'call', traced(an.lossOrders.length, String(an.lossOrders.length),
        { table: 'sales_orders', column: 'chi_phi_thuc_hien_vnd, gia_tri_hop_dong_vnd', rows: an.lossOrders.map((o) => o.order_id).join(', ') },
        'Đơn hàng có chi phí thực hiện lớn hơn giá trị hợp đồng'));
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
