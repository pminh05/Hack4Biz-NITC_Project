// Non-loan options, estimated from receivables and payables; each needs the customer's confirmation. [ASM §5.1] [ASM §6.2-Evaluate]
import type { Analysis, CaseRow, Forecast, Recommendation } from '@biz/contracts';
import type { CaseContext } from '../analyze/index.ts';
import { dmy, vnd } from '../format.ts';
import { day, num } from '../values.ts';

export type NonLoanOption = Recommendation['nonLoan'][number];

const largestFirst = <R extends { con_lai_vnd: string }>(a: R, b: R) => num(b.con_lai_vnd) - num(a.con_lai_vnd);

export function nonLoan(c: CaseRow, cf: Forecast, an: Analysis['an'], ctx: CaseContext): NonLoanOption[] {
  if (cf.status === 'ok') return [];
  const out: Omit<NonLoanOption, 'confirm'>[] = [];
  const winEnd = cf.lastNeg ? cf.weeks[cf.lastNeg - 1]!.end : cf.weeks[Math.min(cf.weeks.length, 13) - 1]!.end;
  if (an.arOver > 0) {
    const n = ctx.arOpen.filter((r) => r.trang_thai === 'qua_han').length;
    out.push({ k: 'Thu nợ quá hạn', amount: an.arOver, detail: 'Đòi ' + n + ' hóa đơn quá hạn', src: 'accounts_receivable (qua_han)' });
  }
  const early = ctx.arOpen
    .filter((r) => r.trang_thai !== 'qua_han' && day(r.ngay_thu_du_kien) > day(cf.critical || winEnd))
    .sort(largestFirst)[0];
  if (early) {
    out.push({ k: 'Xin khách thu sớm hoặc ứng trước', amount: num(early.con_lai_vnd), detail: early.invoice_id + ' của ' + early.customer_code + ', dự kiến thu ' + dmy(early.ngay_thu_du_kien), src: 'accounts_receivable (' + early.invoice_id + ')' });
  }
  const ap = ctx.apOpen.filter((r) => day(r.han_thanh_toan) <= day(winEnd)).sort(largestFirst)[0];
  if (ap) {
    out.push({ k: 'Xin nhà cung cấp giãn hạn', amount: num(ap.con_lai_vnd), detail: ap.bill_id + ' của ' + ap.supplier_code + ', hạn ' + dmy(ap.han_thanh_toan), src: 'accounts_payable (' + ap.bill_id + ')' });
  }
  out.push({ k: 'Góp thêm vốn chủ', amount: null, detail: 'Dữ liệu không có số tiền vốn chủ; chủ tự xoay được ' + num(c.so_ngay_co_the_tu_xoay) + ' ngày', src: 'working_capital_cases.so_ngay_co_the_tu_xoay' });
  out.push({ k: 'Dời hoặc cắt khoản chi chưa bắt buộc', amount: null, detail: 'Rà chi vận hành tháng ' + vnd(cf.opex) + ' cùng khách', src: 'working_capital_cases.chi_phi_van_hanh_thang_vnd' });
  return out.map((x) => ({ ...x, confirm: 'Cần khách xác nhận' }));
}
