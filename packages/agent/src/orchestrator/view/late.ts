// Late-payment scenario for the RM: customers pay as late as the slowest tenth of this business's paid invoices,
// so part of every week's inflow slips into later weeks. A risk read beside B(k), never in its place: the factual
// deficit, the buffer and the need stay those of [ASM §AppA-RefCash]. [ASM §6.2-Forecast] [ASM §6.2-Recommend]
// Not in src/steps, as figures.ts: the engine output is the one checked against the answer keys.
import { dm, short, traced, vnd, type Evaluated } from '../../steps/index.ts';
import { toN } from '../../steps/values.ts';
import type { Late } from '../types.ts';

/** The slow tail the scenario takes: the delay at or above which the slowest tenth of paid invoices came in. */
const TAIL = 0.9;

/**
 * Days each paid invoice came in after its due date. On a paid row `ngay_thu_du_kien` is the day the money arrived:
 * every one matches a customer receipt of the same amount in `bank_transactions`.
 */
export function paidDelays(ar: Evaluated['ctx']['ar']): number[] {
  return ar.flatMap((r) => {
    const paid = toN(r.ngay_thu_du_kien), due = toN(r.han_thanh_toan);
    return r.trang_thai === 'da_thu' && paid != null && due != null ? [paid - due] : [];
  });
}

/** Each week's inflow `days` later, spread evenly over its 7 days; what passes the last week leaves the horizon. */
export function shiftInflows(thu: readonly number[], days: number): number[] {
  const whole = Math.floor(days / 7), part = (days % 7) / 7;
  const out = thu.map(() => 0);
  thu.forEach((x, i) => {
    const slip = Math.round(x * part);
    if (i + whole < out.length) out[i + whole]! += x - slip;
    if (i + whole + 1 < out.length) out[i + whole + 1]! += slip;
  });
  return out;
}

const oneDecimal = (x: number) => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');

/** The scenario of one stored result; null without a paid invoice or when the slow tail is no later than usual. */
export function lateScenario(r: Pick<Evaluated, 'c' | 'cf' | 'ctx'>): Late | null {
  const { cf } = r, id = r.c.sme_id;
  const delays = paidDelays(r.ctx.ar);
  if (!delays.length || !cf.weeks.length) return null;
  const tail = [...delays].sort((a, b) => a - b)[Math.ceil(TAIL * delays.length) - 1]!;
  const mean = delays.reduce((s, d) => s + d, 0) / delays.length;
  const extra = Math.max(0, Math.round(tail - mean));
  if (!extra) return null;

  const thu = shiftInflows(cf.weeks.map((w) => w.thu), extra);
  let b = cf.b0;
  const weeks = cf.weeks.map((w, i) => ({ k: w.k, thu: thu[i]!, b: (b = b + thu[i]! - w.chi) }));
  let minB = Infinity, minWeek: number | null = null, firstNeg: number | null = null;
  for (const w of weeks) {
    if (w.b < minB) { minB = w.b; minWeek = w.k; }
    if (w.b < 0 && firstNeg == null) firstNeg = w.k;
  }
  // As the reference counts it: the first week after the lowest one back at the buffer.
  const recoverWeek = weeks.find((w) => minWeek != null && w.k > minWeek && w.b >= cf.buffer)?.k ?? null;
  const lower = Math.max(0, cf.minB - minB);

  const range = (k: number | null) => {
    const w = k ? cf.weeks[k - 1] : undefined;
    return w ? `${dm(w.start)}–${dm(w.end)}` : '—';
  };
  const weekly = { table: 'weekly_cashflow_forecast', column: 'thu_ky_vong_vnd, chi_ky_vong_vnd', rows: `${id}, tuần 1–${weeks.length}` } as const;
  const slip = `Tiền thu mỗi tuần về chậm ${extra} ngày, rải đều 7 ngày trong tuần; ` +
    `B'(k) = B'(k−1) + thu'(k) − chi(k), B'(0) = ${vnd(cf.b0)}`;
  return {
    extraDays: traced(extra, `${extra} ngày`,
      { table: 'accounts_receivable', column: 'han_thanh_toan, ngay_thu_du_kien, trang_thai', rows: `${id}, ${delays.length} hóa đơn đã thu` },
      `Hóa đơn đã thu về sau hạn trung bình ${oneDecimal(mean)} ngày; 10% hóa đơn chậm nhất về sau hạn từ ${tail} ngày trở lên; ` +
      `chậm thêm = ${tail} − ${oneDecimal(mean)} ≈ ${extra} ngày. Giả định: dự báo chuẩn đã tính mức chậm trung bình`), // ASSUMPTION
    minB: traced(minB, short(minB), weekly, `${slip}; thấp nhất ${vnd(minB)}, tuần ${range(minWeek)}`),
    minWeek,
    lower: traced(lower, short(lower), weekly,
      `min B(k) − min B'(k) = ${vnd(cf.minB)} − (${vnd(minB)}) = ${vnd(lower)}; số thiếu, mức nên giữ và nhu cầu vốn vẫn tính theo B(k)`),
    firstNeg,
    recoverWeek,
    weeks,
  };
}
