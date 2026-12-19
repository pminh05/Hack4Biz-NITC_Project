// Non-loan options, estimated from receivables and payables; each needs the customer's confirmation. [ASM §5.1] [ASM §6.2-Evaluate]
import { byLang, lang, type Analysis, type CaseRow, type Forecast, type Recommendation } from '@biz/contracts';
import type { CaseContext } from '../analyze/index.ts';
import { dmy, vnd } from '../format.ts';
import { day, many, num } from '../values.ts';

export type NonLoanOption = Recommendation['nonLoan'][number];

// The keys `k` are identifiers (the LLM facts and the screens look them up): Vietnamese in every language.
// NON_LOAN_EN names them where a key is shown as it is.
const NON_LOAN_EN: Record<string, string> = {
  'Thu nợ quá hạn': 'Chase overdue invoices',
  'Xin khách thu sớm hoặc ứng trước': 'Ask customers to pay early or in advance',
  'Xin nhà cung cấp giãn hạn': 'Ask suppliers for more time to pay',
  'Góp thêm vốn chủ': 'Put in more of your own capital',
  'Dời hoặc cắt khoản chi chưa bắt buộc': 'Delay or cut spending that can wait',
};
/** A non-loan key in the language in force. */
export const nonLoanLabel = (k: string) => (lang() === 'en' ? NON_LOAN_EN[k] ?? k : k);

const T = byLang({
  en: {
    chase: (n: number) => (n === 1 ? 'Contact the customer to collect 1 overdue invoice' : `Contact the customers to collect ${n} overdue invoices`),
    early: (id: string, who: string, date: string) => `Invoice ${id} to ${who}, expected ${date}`,
    supplier: (id: string, who: string, date: string) => `Bill ${id} from ${who}, due ${date}`,
    capital: (days: number) => (days ? `No figure for the owner's own capital in the data; you can cover ${many(days, 'more day', 'more days')} yourself` : "No figure for the owner's own capital in the data"),
    costs: (opex: string) => `Go through the ${opex} of monthly operating costs with your VPBank relationship manager`,
    confirm: 'To be confirmed by the owner',
  },
  vi: {
    chase: (n: number) => 'Đòi ' + n + ' hóa đơn quá hạn',
    early: (id: string, who: string, date: string) => id + ' của ' + who + ', dự kiến thu ' + date,
    supplier: (id: string, who: string, date: string) => id + ' của ' + who + ', hạn ' + date,
    capital: (days: number) => 'Dữ liệu không có số tiền vốn chủ; chủ tự xoay được ' + days + ' ngày',
    costs: (opex: string) => 'Rà chi vận hành tháng ' + opex + ' cùng khách',
    confirm: 'Cần khách xác nhận',
  },
});

const largestFirst = <R extends { con_lai_vnd: string }>(a: R, b: R) => num(b.con_lai_vnd) - num(a.con_lai_vnd);

export function nonLoan(c: CaseRow, cf: Forecast, an: Analysis['an'], ctx: CaseContext): NonLoanOption[] {
  if (cf.status === 'ok') return [];
  const out: Omit<NonLoanOption, 'confirm'>[] = [], t = T();
  const winEnd = cf.lastNeg ? cf.weeks[cf.lastNeg - 1]!.end : cf.weeks[Math.min(cf.weeks.length, 13) - 1]!.end;
  if (an.arOver > 0) {
    const n = ctx.arOpen.filter((r) => r.trang_thai === 'qua_han').length;
    out.push({ k: 'Thu nợ quá hạn', amount: an.arOver, detail: t.chase(n), src: 'accounts_receivable (qua_han)' });
  }
  const early = ctx.arOpen
    .filter((r) => r.trang_thai !== 'qua_han' && day(r.ngay_thu_du_kien) > day(cf.critical || winEnd))
    .sort(largestFirst)[0];
  if (early) {
    out.push({ k: 'Xin khách thu sớm hoặc ứng trước', amount: num(early.con_lai_vnd), detail: t.early(early.invoice_id, early.customer_code, dmy(early.ngay_thu_du_kien)), src: 'accounts_receivable (' + early.invoice_id + ')' });
  }
  const ap = ctx.apOpen.filter((r) => day(r.han_thanh_toan) <= day(winEnd)).sort(largestFirst)[0];
  if (ap) {
    out.push({ k: 'Xin nhà cung cấp giãn hạn', amount: num(ap.con_lai_vnd), detail: t.supplier(ap.bill_id, ap.supplier_code, dmy(ap.han_thanh_toan)), src: 'accounts_payable (' + ap.bill_id + ')' });
  }
  out.push({ k: 'Góp thêm vốn chủ', amount: null, detail: t.capital(num(c.so_ngay_co_the_tu_xoay)), src: 'working_capital_cases.so_ngay_co_the_tu_xoay' });
  out.push({ k: 'Dời hoặc cắt khoản chi chưa bắt buộc', amount: null, detail: t.costs(vnd(cf.opex)), src: 'working_capital_cases.chi_phi_van_hanh_thang_vnd' });
  return out.map((x) => ({ ...x, confirm: t.confirm }));
}
