// Funding source value, the named repayment source, the product cap and the rate used for the cost estimate.
import { byLang, type CaseRow, type Forecast, type Params, type ProductEval, type ProductRow } from '@biz/contracts';
import type { CaseContext } from '../analyze/index.ts';
import { pct, short } from '../format.ts';
import type { From } from '../traced.ts';
import { INV_OK, many, num, toD } from '../values.ts';

type Repay = NonNullable<ProductEval['src']['repay']>;
type Named = { repay: Repay; from: From } | null;
/** The prototype's `src` (value is Infinity when unsecured), plus where the repayment date comes from. */
export type Funding = { src: { value: number; vSrc: string; repay: Repay | null }; repayFrom: From | null };

const T = byLang({
  en: {
    recovers: (k: number) => 'Cash flow recovers above the cash buffer in T' + k,
    recoversSrc: (k: number) => `weekly_cashflow_forecast (B(k) ≥ buffer, week ${k})`,
    week: (id: string, k: number) => `${id}, week ${k}`,
    invoice: (id: string, who: string) => `Invoice ${id} to ${who}`,
    order: (id: string, who: string) => `Order ${id} from ${who}`,
    exportDocs: (id: string) => `Export documents ${id}`,
    marketplace: 'Marketplace revenue awaiting settlement',
    marketplaceSrc: (d: number) => `Assumption: the marketplace settles within ${many(d, 'day')}`,
    marketplaceRows: (d: number) => `submission date + ${many(d, 'day')} (assumption)`,
    harvest: 'Harvest',
    unsecured: 'unsecured: no source needed',
    revCap: (cap: number) => `unsecured cap ${short(cap)}`,
    ownRate: "Rate of the customer's existing credit line",
    top: (lo: string, hi: string) => `Top of the ${lo}–${hi} band (cautious)`,
    cic: (cic: number, f: string, lo: string, hi: string) => `Interpolated for CIC group ${cic} (factor ${f}) within the ${lo}–${hi} band`,
  },
  vi: {
    recovers: (k: number) => 'Dòng tiền tự hồi phục trên buffer ở T' + k,
    recoversSrc: (k: number) => 'weekly_cashflow_forecast (B(k) ≥ buffer, tuần ' + k + ')',
    week: (id: string, k: number) => id + ', tuần ' + k,
    invoice: (id: string, who: string) => 'Hóa đơn ' + id + ' của ' + who,
    order: (id: string, who: string) => 'Đơn ' + id + ' của ' + who,
    exportDocs: (id: string) => 'Bộ chứng từ ' + id,
    marketplace: 'Doanh thu sàn chờ đối soát',
    marketplaceSrc: (d: number) => 'ASSUMPTION: sàn đối soát trong ' + d + ' ngày',
    marketplaceRows: (d: number) => 'ngày nộp + ' + d + ' ngày (ASSUMPTION)',
    harvest: 'Vụ thu hoạch',
    unsecured: 'tín chấp: không cần nguồn',
    revCap: (cap: number) => 'trần tín chấp ' + cap / 1e9 + ' tỷ (ĐỀ XUẤT)',
    ownRate: 'Lãi suất hạn mức hiện có của khách',
    top: (lo: string, hi: string) => 'Trần dải ' + lo + '–' + hi + ' (thận trọng)',
    cic: (cic: number, f: string, lo: string, hi: string) => 'Nội suy CIC ' + cic + ' (hệ số ' + f + ') trong dải ' + lo + '–' + hi,
  },
});

const named = (date: string, name: string, src: string, from: From): Named => ({ repay: { date, name, src }, from });

/** End of the first week after the low point where B(k) is back above the buffer. [ASM §AppC-N4] */
function cashRecovery(c: CaseRow, cf: Forecast): Named {
  if (cf.recoverWeek == null) return null;
  const w = cf.weeks[cf.recoverWeek - 1]!, t = T();
  return named(w.end, t.recovers(cf.recoverWeek), t.recoversSrc(cf.recoverWeek),
    { table: 'weekly_cashflow_forecast', column: 'ngay_ket_thuc', rows: t.week(c.sme_id, cf.recoverWeek) });
}

// Funding source value and the named repayment source [ASM §AppA-9] [ASM §AppC-N4]
export function sourceOf(c: CaseRow, p: ProductRow, ctx: CaseContext, cf: Forecast, P: Params, startN: number): Funding {
  const s = p.nguon_tai_san, t = T();
  const fund = (value: number, vSrc: string, x: Named): Funding => ({ src: { value, vSrc, repay: x ? x.repay : null }, repayFrom: x ? x.from : null });
  if (s === 'han_muc_hien_huu') return fund(num(c.han_muc_chua_dung_vnd), 'working_capital_cases.han_muc_chua_dung_vnd', cashRecovery(c, cf));
  if (s === 'khoan_phai_thu' || s === 'chuoi_cung_ung') {
    const r = ctx.conf;
    return fund(num(c.cong_no_xac_nhan_vnd), 'working_capital_cases.cong_no_xac_nhan_vnd (A-02)', r && named(r.ngay_thu_du_kien,
      t.invoice(r.invoice_id, r.customer_code), 'accounts_receivable.ngay_thu_du_kien (' + r.invoice_id + ')',
      { table: 'accounts_receivable', column: 'ngay_thu_du_kien', rows: r.invoice_id }));
  }
  if (s === 'don_hang') {
    const o = ctx.order;
    return fund(num(c.chi_phi_don_hang_vnd), 'working_capital_cases.chi_phi_don_hang_vnd', o && named(o.ngay_thu_tien_du_kien,
      t.order(o.order_id, o.customer_code), 'sales_orders.ngay_thu_tien_du_kien (' + o.order_id + ')',
      { table: 'sales_orders', column: 'ngay_thu_tien_du_kien', rows: o.order_id }));
  }
  if (s === 'chung_tu_xuat') {
    const r = ctx.exp;
    return fund(num(c.chung_tu_xuat_vnd), 'working_capital_cases.chung_tu_xuat_vnd', r && named(r.ngay_thu_du_kien,
      t.exportDocs(r.invoice_id), 'accounts_receivable.ngay_thu_du_kien (' + r.invoice_id + ')',
      { table: 'accounts_receivable', column: 'ngay_thu_du_kien', rows: r.invoice_id }));
  }
  if (s === 'san_tmdt') {
    return fund(num(c.doanh_thu_san_cho_ve_vnd), 'working_capital_cases.doanh_thu_san_cho_ve_vnd', named(toD(startN + P.marketplaceDays),
      t.marketplace, t.marketplaceSrc(P.marketplaceDays),
      { table: 'params', column: 'marketplaceDays', rows: t.marketplaceRows(P.marketplaceDays) }));
  }
  if (s === 'nong_san') {
    return fund(num(c.gia_tri_tsbd_vnd), 'working_capital_cases.gia_tri_tsbd_vnd', c.ngay_thu_vu_du_kien
      ? named(c.ngay_thu_vu_du_kien, t.harvest, 'working_capital_cases.ngay_thu_vu_du_kien', { table: 'working_capital_cases', column: 'ngay_thu_vu_du_kien', rows: c.sme_id })
      : cashRecovery(c, cf));
  }
  if (s === 'tsbd_cung' || s === 'hang_ton_hoac_tsbd') {
    return fund(num(c.gia_tri_tsbd_vnd), 'working_capital_cases.gia_tri_tsbd_vnd (' + c.loai_tsbd + ')', cashRecovery(c, cf));
  }
  return fund(Infinity, t.unsecured, cashRecovery(c, cf));
}

/** Product cap; the unused limit when the catalogue has none; the ĐỀ XUẤT unsecured cap for P-VPB-REV. [ASM §AppA-10] */
export function capOf(c: CaseRow, p: ProductRow, P: Params): { cap: number; capSrc: string } {
  let cap = num(p.han_muc_toi_da_vnd);
  let capSrc = 'financing_products.han_muc_toi_da_vnd';
  if (cap === 0 && p.nguon_tai_san === 'han_muc_hien_huu') { cap = num(c.han_muc_chua_dung_vnd); capSrc = 'han_muc_chua_dung_vnd (A-11)'; }
  if (p.ma_san_pham === 'P-VPB-REV' && !INV_OK.includes(c.loai_tsbd)) {
    cap = Math.min(cap, P.revUnsecuredCap);
    capSrc = T().revCap(P.revUnsecuredCap);
  }
  return { cap, capSrc };
}

/** Annual rate: the existing limit's rate, the band ceiling, or a CIC interpolation in the band. [ASM §6.2-Evaluate] */
export function rateOf(c: CaseRow, p: ProductRow, P: Params): { rate: number; basis: string; how: string } {
  const t = T();
  if (p.nguon_tai_san === 'han_muc_hien_huu') return { rate: num(c.lai_suat_han_muc_hien_huu), basis: 'theo_han_muc_da_cap', how: t.ownRate };
  const lo = num(p.lai_suat_nam_toi_thieu), hi = num(p.lai_suat_nam_toi_da);
  if (P.rateMode === 'max') return { rate: hi, basis: p.co_so_lai_suat, how: t.top(pct(lo), pct(hi)) };
  const cic = Math.max(1, Math.min(5, num(c.nhom_no_cic)));
  let f = P.cicFactor[cic - 1]! + (num(c.so_nam_hoat_dong) < 3 ? P.youngBonus : 0);
  f = Math.min(1, f);
  const rate = Math.round((lo + f * (hi - lo)) * 10000) / 10000;
  return { rate, basis: p.co_so_lai_suat, how: t.cic(cic, f.toFixed(2), pct(lo), pct(hi)) };
}
