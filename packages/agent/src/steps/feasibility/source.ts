// Funding source value, the named repayment source, the product cap and the rate used for the cost estimate.
import type { CaseRow, Forecast, Params, ProductEval, ProductRow } from '@biz/contracts';
import type { CaseContext } from '../analyze/index.ts';
import { pct } from '../format.ts';
import type { From } from '../traced.ts';
import { INV_OK, num, toD } from '../values.ts';

type Repay = NonNullable<ProductEval['src']['repay']>;
type Named = { repay: Repay; from: From } | null;
/** The prototype's `src` (value is Infinity when unsecured), plus where the repayment date comes from. */
export type Funding = { src: { value: number; vSrc: string; repay: Repay | null }; repayFrom: From | null };

const named = (date: string, name: string, src: string, from: From): Named => ({ repay: { date, name, src }, from });

/** End of the first week after the low point where B(k) is back above the buffer. [ASM §AppC-N4] */
function cashRecovery(c: CaseRow, cf: Forecast): Named {
  if (cf.recoverWeek == null) return null;
  const w = cf.weeks[cf.recoverWeek - 1]!;
  return named(w.end, 'Dòng tiền tự hồi phục trên buffer ở T' + cf.recoverWeek, 'weekly_cashflow_forecast (B(k) ≥ buffer, tuần ' + cf.recoverWeek + ')',
    { table: 'weekly_cashflow_forecast', column: 'ngay_ket_thuc', rows: c.sme_id + ', tuần ' + cf.recoverWeek });
}

// Funding source value and the named repayment source [ASM §AppA-9] [ASM §AppC-N4]
export function sourceOf(c: CaseRow, p: ProductRow, ctx: CaseContext, cf: Forecast, P: Params, startN: number): Funding {
  const s = p.nguon_tai_san;
  const fund = (value: number, vSrc: string, x: Named): Funding => ({ src: { value, vSrc, repay: x ? x.repay : null }, repayFrom: x ? x.from : null });
  if (s === 'han_muc_hien_huu') return fund(num(c.han_muc_chua_dung_vnd), 'working_capital_cases.han_muc_chua_dung_vnd', cashRecovery(c, cf));
  if (s === 'khoan_phai_thu' || s === 'chuoi_cung_ung') {
    const r = ctx.conf;
    return fund(num(c.cong_no_xac_nhan_vnd), 'working_capital_cases.cong_no_xac_nhan_vnd (A-02)', r && named(r.ngay_thu_du_kien,
      'Hóa đơn ' + r.invoice_id + ' của ' + r.customer_code, 'accounts_receivable.ngay_thu_du_kien (' + r.invoice_id + ')',
      { table: 'accounts_receivable', column: 'ngay_thu_du_kien', rows: r.invoice_id }));
  }
  if (s === 'don_hang') {
    const o = ctx.order;
    return fund(num(c.chi_phi_don_hang_vnd), 'working_capital_cases.chi_phi_don_hang_vnd', o && named(o.ngay_thu_tien_du_kien,
      'Đơn ' + o.order_id + ' của ' + o.customer_code, 'sales_orders.ngay_thu_tien_du_kien (' + o.order_id + ')',
      { table: 'sales_orders', column: 'ngay_thu_tien_du_kien', rows: o.order_id }));
  }
  if (s === 'chung_tu_xuat') {
    const r = ctx.exp;
    return fund(num(c.chung_tu_xuat_vnd), 'working_capital_cases.chung_tu_xuat_vnd', r && named(r.ngay_thu_du_kien,
      'Bộ chứng từ ' + r.invoice_id, 'accounts_receivable.ngay_thu_du_kien (' + r.invoice_id + ')',
      { table: 'accounts_receivable', column: 'ngay_thu_du_kien', rows: r.invoice_id }));
  }
  if (s === 'san_tmdt') {
    return fund(num(c.doanh_thu_san_cho_ve_vnd), 'working_capital_cases.doanh_thu_san_cho_ve_vnd', named(toD(startN + P.marketplaceDays),
      'Doanh thu sàn chờ đối soát', 'ASSUMPTION: sàn đối soát trong ' + P.marketplaceDays + ' ngày',
      { table: 'params', column: 'marketplaceDays', rows: 'ngày nộp + ' + P.marketplaceDays + ' ngày (ASSUMPTION)' }));
  }
  if (s === 'nong_san') {
    return fund(num(c.gia_tri_tsbd_vnd), 'working_capital_cases.gia_tri_tsbd_vnd', c.ngay_thu_vu_du_kien
      ? named(c.ngay_thu_vu_du_kien, 'Vụ thu hoạch', 'working_capital_cases.ngay_thu_vu_du_kien', { table: 'working_capital_cases', column: 'ngay_thu_vu_du_kien', rows: c.sme_id })
      : cashRecovery(c, cf));
  }
  if (s === 'tsbd_cung' || s === 'hang_ton_hoac_tsbd') {
    return fund(num(c.gia_tri_tsbd_vnd), 'working_capital_cases.gia_tri_tsbd_vnd (' + c.loai_tsbd + ')', cashRecovery(c, cf));
  }
  return fund(Infinity, 'tín chấp: không cần nguồn', cashRecovery(c, cf));
}

/** Product cap; the unused limit when the catalogue has none; the ĐỀ XUẤT unsecured cap for P-VPB-REV. [ASM §AppA-10] */
export function capOf(c: CaseRow, p: ProductRow, P: Params): { cap: number; capSrc: string } {
  let cap = num(p.han_muc_toi_da_vnd);
  let capSrc = 'financing_products.han_muc_toi_da_vnd';
  if (cap === 0 && p.nguon_tai_san === 'han_muc_hien_huu') { cap = num(c.han_muc_chua_dung_vnd); capSrc = 'han_muc_chua_dung_vnd (A-11)'; }
  if (p.ma_san_pham === 'P-VPB-REV' && !INV_OK.includes(c.loai_tsbd)) {
    cap = Math.min(cap, P.revUnsecuredCap);
    capSrc = 'trần tín chấp ' + P.revUnsecuredCap / 1e9 + ' tỷ (ĐỀ XUẤT)';
  }
  return { cap, capSrc };
}

/** Annual rate: the existing limit's rate, the band ceiling, or a CIC interpolation in the band. [ASM §6.2-Evaluate] */
export function rateOf(c: CaseRow, p: ProductRow, P: Params): { rate: number; basis: string; how: string } {
  if (p.nguon_tai_san === 'han_muc_hien_huu') return { rate: num(c.lai_suat_han_muc_hien_huu), basis: 'theo_han_muc_da_cap', how: 'Lãi suất hạn mức hiện có của khách' };
  const lo = num(p.lai_suat_nam_toi_thieu), hi = num(p.lai_suat_nam_toi_da);
  if (P.rateMode === 'max') return { rate: hi, basis: p.co_so_lai_suat, how: 'Trần dải ' + pct(lo) + '–' + pct(hi) + ' (thận trọng)' };
  const cic = Math.max(1, Math.min(5, num(c.nhom_no_cic)));
  let f = P.cicFactor[cic - 1]! + (num(c.so_nam_hoat_dong) < 3 ? P.youngBonus : 0);
  f = Math.min(1, f);
  const rate = Math.round((lo + f * (hi - lo)) * 10000) / 10000;
  return { rate, basis: p.co_so_lai_suat, how: 'Nội suy CIC ' + cic + ' (hệ số ' + f.toFixed(2) + ') trong dải ' + pct(lo) + '–' + pct(hi) };
}
