// Step 2. Analyze: the case's position (receivables, payables, margins, limits) and the named causes of the gap.
// [ASM §6.2-Analyze]
import { byLang, nameOf, type Analysis, type Atom, type CaseData, type CaseRow, type Forecast, type Params, type TracedNumber } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import { forecastCase } from '../forecast/index.ts';
import { dmy, pct, short, vnd } from '../format.ts';
import { traced } from '../traced.ts';
import { day, many, num, ownRows } from '../values.ts';

export type CaseContext = Analysis['ctx'];
export type MetricsTraced = Record<'arOpen' | 'apOpen' | 'unused' | 'debt', TracedNumber>;
export type CaseMetrics = Analysis['an'] & { traced: MetricsTraced };
export type Cause = Analysis['causes'][number];
export type CaseAnalysis = { ctx: CaseContext; an: CaseMetrics; causes: Cause[] };

/** Open items and the rows that fund or repay: largest confirmed receivable, funded order, export documents. */
export function caseContext(c: CaseRow, d: CaseData): CaseContext {
  const ar = ownRows(c, d.ar), ap = ownRows(c, d.ap), so = ownRows(c, d.orders);
  const arOpen = ar.filter((r) => num(r.con_lai_vnd) > 0);
  const apOpen = ap.filter((r) => num(r.con_lai_vnd) > 0);
  const confirmed = arOpen.filter((r) => num(r.xac_nhan_cong_no) === 1).sort((a, b) => num(b.con_lai_vnd) - num(a.con_lai_vnd));
  const conf = confirmed.find((r) => num(r.con_lai_vnd) === num(c.cong_no_xac_nhan_vnd)) || confirmed[0] || null;
  const order = so.find((r) => num(r.la_nguon_tai_tro_don_hang) === 1) || so[0] || null;
  const exp = arOpen.find((r) => num(r.bo_chung_tu_xuat) === 1) || null;
  return { ar, ap, so, arOpen, apOpen, conf, order, exp };
}

const T = byLang({
  en: {
    open: (id: string, n: number) => `${id}, ${many(n, 'open invoice')}`,
    owed: (sum: string, over: string) => `Sum of con_lai_vnd > 0 = ${sum}; overdue ${over}`,
    unused: (used: string, total: string) => `Taken directly; ${used} used of a credit line of ${total}`,
    direct: 'Taken directly',
    slow: 'Slow collections',
    slowEv: (n: number, v: string) => `${many(n, 'overdue receivable invoice')}, ${v} still owed`,
    order: 'Paying upfront for an order',
    orderEv: (id: string, cost: string, paid: string) => `Order ${id} needs ${cost}; payment expected ${paid}`,
    stock: 'Stocking up before the selling season',
    stockEv: (v: string, industry: string) => `Inventory held as collateral ${v}; industry: ${industry}`,
    bills: 'Supplier payments fall in the short period',
    billsEv: (n: number, by: string, v: string) => `${many(n, 'payable bill')} due before ${by}, ${v} in total`,
    margin: 'Gross margin does not cover operating costs',
    marginEv: (gm: string, opex: string) => `Gross margin ${gm} < operating costs/revenue ${opex}`,
    loss: 'Loss-making order',
    lossEv: (id: string, cost: string, value: string) => `Order ${id} costs ${cost} to deliver but is worth only ${value}`,
    limit: 'Existing credit line nearly used up',
    limitEv: (used: string, left: string) => `${used} used, ${left} left`,
  },
  vi: {
    open: (id: string, n: number) => id + ', ' + n + ' hóa đơn còn mở',
    owed: (sum: string, over: string) => 'Tổng con_lai_vnd > 0 = ' + sum + '; quá hạn ' + over,
    unused: (used: string, total: string) => 'Lấy trực tiếp; đã dùng ' + used + ' của hạn mức ' + total,
    direct: 'Lấy trực tiếp',
    slow: 'Thu tiền chậm',
    slowEv: (n: number, v: string) => n + ' hóa đơn phải thu quá hạn, còn ' + v,
    order: 'Chi trước cho đơn hàng',
    orderEv: (id: string, cost: string, paid: string) => 'Đơn ' + id + ' cần ' + cost + ', thu tiền ' + paid,
    stock: 'Nhập hàng trước mùa bán',
    stockEv: (v: string, industry: string) => 'Tồn kho làm TSBĐ ' + v + '; ngành ' + industry,
    bills: 'Trả nhà cung cấp dồn vào kỳ thiếu',
    billsEv: (n: number, by: string, v: string) => n + ' hóa đơn phải trả đến hạn trước ' + by + ', tổng ' + v,
    margin: 'Biên gộp không đủ bù chi phí vận hành',
    marginEv: (gm: string, opex: string) => 'Biên gộp ' + gm + ' < chi phí vận hành/doanh thu ' + opex,
    loss: 'Đơn hàng lỗ',
    lossEv: (id: string, cost: string, value: string) => id + ': chi ' + cost + ' > giá trị ' + value,
    limit: 'Hạn mức hiện có gần hết',
    limitEv: (used: string, left: string) => 'Đã dùng ' + used + ', còn ' + left,
  },
});

const owed = (rows: readonly { con_lai_vnd: string }[]) => rows.reduce((s, r) => s + num(r.con_lai_vnd), 0);
const overdue = <R extends { trang_thai: string }>(rows: readonly R[]) => rows.filter((r) => r.trang_thai === 'qua_han');

/** Indicators of 4. DATA_MAPPING section 5. */
export function metrics(c: CaseRow, d: CaseData, ctx: CaseContext): CaseMetrics {
  const mf = ownRows(c, d.monthly);
  const rev12 = num(c.doanh_thu_12_thang_vnd);
  const cogs12 = mf.reduce((s, r) => s + num(r.gia_von_vnd), 0);
  const arOpen = owed(ctx.arOpen), arOver = owed(overdue(ctx.arOpen));
  const apOpen = owed(ctx.apOpen), apOver = owed(overdue(ctx.apOpen));
  const byCust: Record<string, number> = {};
  for (const r of ctx.arOpen) byCust[r.customer_code] = (byCust[r.customer_code] || 0) + num(r.con_lai_vnd);
  let topCust: string | null = null, topShare = 0;
  for (const k of Object.keys(byCust)) {
    const sh = arOpen ? byCust[k]! / arOpen : 0;
    if (sh > topShare) { topShare = sh; topCust = k; }
  }
  const limitTotal = num(c.han_muc_tong_vnd), unused = num(c.han_muc_chua_dung_vnd);
  const gm = num(c.loi_nhuan_gop_pct), opexR = num(c.chi_phi_van_hanh_tren_doanh_thu);
  const lossOrders = ctx.so.filter((o) => num(o.chi_phi_thuc_hien_vnd) > num(o.gia_tri_hop_dong_vnd));
  const an = {
    gm, opexR, structural: gm < opexR, rev12, cogs12, arOpen, arOver, apOpen, apOver,
    dso: rev12 ? Math.round((arOpen / rev12) * 365) : null, dpo: cogs12 ? Math.round((apOpen / cogs12) * 365) : null,
    cic: num(c.nhom_no_cic), overdue: num(c.no_qua_han) === 1, debt: num(c.du_no_hien_huu_vnd), limitTotal, unused,
    limitUsed: limitTotal ? (limitTotal - unused) / limitTotal : null, limitRate: num(c.lai_suat_han_muc_hien_huu),
    collateral: c.loai_tsbd, collateralValue: num(c.gia_tri_tsbd_vnd), topCust, topShare, lossOrders,
    months: mf.map((r) => ({ m: r.thang, rev: num(r.doanh_thu_vnd), cogs: num(r.gia_von_vnd), opex: num(r.chi_phi_van_hanh_vnd), ebitda: num(r.ebitda_vnd) })),
  };
  return { ...an, traced: metricsTraced(c, an, ctx) };
}

// [ASM §6.4-P5]
function metricsTraced(c: CaseRow, an: Analysis['an'], ctx: CaseContext): MetricsTraced {
  const id = c.sme_id;
  const t = T(), open = (n: number) => t.open(id, n);
  return {
    arOpen: traced(an.arOpen, short(an.arOpen), { table: 'accounts_receivable', column: 'con_lai_vnd, trang_thai', rows: open(ctx.arOpen.length) },
      t.owed(vnd(an.arOpen), vnd(an.arOver))),
    apOpen: traced(an.apOpen, short(an.apOpen), { table: 'accounts_payable', column: 'con_lai_vnd, trang_thai', rows: open(ctx.apOpen.length) },
      t.owed(vnd(an.apOpen), vnd(an.apOver))),
    unused: traced(an.unused, short(an.unused), { table: 'working_capital_cases', column: 'han_muc_chua_dung_vnd, han_muc_tong_vnd', rows: id },
      t.unused(pct(an.limitUsed || 0), vnd(an.limitTotal))),
    debt: traced(an.debt, short(an.debt), { table: 'working_capital_cases', column: 'du_no_hien_huu_vnd', rows: id }, t.direct),
  };
}

// [ASM §6.2-Analyze] name each cause with evidence from the data
export function causes(c: CaseRow, cf: Forecast, an: Analysis['an'], ctx: CaseContext): Cause[] {
  const out: Cause[] = [];
  if (cf.status === 'ok') return out;
  const t = T();
  const last = cf.lastNeg ? cf.lastNeg : cf.thinWeeks.length ? cf.thinWeeks[cf.thinWeeks.length - 1]! : 13;
  const winEnd = cf.weeks[last - 1]!.end;
  if (an.arOver > 0) {
    const n = overdue(ctx.arOpen).length;
    out.push({ k: t.slow, ev: t.slowEv(n, vnd(an.arOver)), src: 'accounts_receivable.trang_thai = qua_han' });
  }
  if (num(c.chi_phi_don_hang_vnd) > 0 && ctx.order) {
    const o = ctx.order;
    out.push({ k: t.order, ev: t.orderEv(o.order_id, vnd(num(o.chi_phi_thuc_hien_vnd)), dmy(o.ngay_thu_tien_du_kien)), src: 'sales_orders (' + o.order_id + ')' });
  }
  if (c.loai_tsbd === 'hang_ton' && c.ma_nganh.includes('phan_phoi')) {
    out.push({ k: t.stock, ev: t.stockEv(vnd(an.collateralValue), nameOf('industry', c.nganh)), src: 'working_capital_cases.loai_tsbd, gia_tri_tsbd_vnd' });
  }
  const apDue = ctx.apOpen.filter((r) => day(r.han_thanh_toan) <= day(winEnd));
  if (apDue.length) {
    out.push({ k: t.bills, ev: t.billsEv(apDue.length, dmy(winEnd), vnd(owed(apDue))), src: 'accounts_payable.han_thanh_toan' });
  }
  if (an.structural) {
    out.push({ k: t.margin, ev: t.marginEv(pct(an.gm), pct(an.opexR)), src: 'working_capital_cases.loi_nhuan_gop_pct, chi_phi_van_hanh_tren_doanh_thu' });
  }
  if (an.lossOrders.length) {
    const ev = an.lossOrders.map((o) => t.lossEv(o.order_id, vnd(num(o.chi_phi_thuc_hien_vnd)), vnd(num(o.gia_tri_hop_dong_vnd)))).join('; ');
    out.push({ k: t.loss, ev, src: 'sales_orders.chi_phi_thuc_hien_vnd > gia_tri_hop_dong_vnd' });
  }
  if (an.limitUsed != null && an.limitUsed > 0.95) {
    out.push({ k: t.limit, ev: t.limitEv(pct(an.limitUsed), vnd(an.unused)), src: 'han_muc_tong_vnd, han_muc_chua_dung_vnd' });
  }
  return out;
}

export function analyze(data: CaseData, cf: Forecast): CaseAnalysis {
  const c = data.case;
  const ctx = caseContext(c, data);
  const an = metrics(c, data, ctx);
  return { ctx, an, causes: causes(c, cf, an, ctx) };
}

/** Steps up to 3 for one case (the causes need the forecast's shortage window), so this block runs on its own. */
export function analyzeCase(data: CaseData, P: Params) {
  const s = forecastCase(data, P);
  return { ...s, ...analyze(data, s.cf) };
}

export const atom: Atom<CaseAnalysis> = {
  name: 'analyze',
  run: ({ data, params }) => {
    const { ctx, an, causes } = analyzeCase(data, resolveParams(params));
    return { ctx, an, causes };
  },
};
