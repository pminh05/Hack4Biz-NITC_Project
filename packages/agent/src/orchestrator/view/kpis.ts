// Labelled traced figures for the screens [ASM §6.4-P5] and the assumptions behind them. Labels are plain
// Vietnamese with no internal codes; every value keeps its table, column, rows and formula.
import { byLang, nameOf, type CaseData, type Params, type TracedItem } from '@biz/contracts';
import type { CaseContext, CaseMetrics, CashFlow, Evaluated } from '../../steps/index.ts';
import { dmy, many, short, traced } from '../../steps/index.ts';

const item = (key: string, label: string, value: TracedItem['value']): TracedItem => ({ key, label, value });

const T = byLang({
  en: {
    b0: 'Available cash today',
    deficit: 'Real shortfall, before the cash buffer',
    minB: 'Lowest balance in 26 weeks',
    firstNeg: 'First week below zero',
    buffer: 'Recommended cash buffer',
    need: 'Funding need, including the cash buffer',
    critical: 'Major payment date',
    arOpen: 'Open receivables',
    apOpen: 'Open payables',
    unused: 'Unused credit line',
    debt: 'Outstanding debt',
    amount: 'Recommended amount',
    interest: 'Estimated interest',
    fee: 'Estimated fee',
    cost: 'Estimated total cost',
    repayDate: 'Date the repayment source comes in',
    weekly: "Each week's balance comes from the weekly forecast only; the receivables and payables ledgers explain it and name the repayment source.",
    bufferRule: (days: number, min: string) =>
      `The cash buffer is the larger of ${days}/30 of monthly operating costs and ${min}; a parameter set by the team, changed in Operations › Parameters.`,
    line: 'The existing credit line stays in place for all 26 weeks.',
    critAssumed: 'The data has no major payment date: the first day of the first week below zero is used for now.',
    critTaken: (n: number) => `The major payment date comes from the file; the owner can cover ${many(n, 'more day', 'more days')} on their own.`,
    critNone: 'The data has no major payment date, and no week goes below zero.',
    fromSubmit: (d: string) => `Days until funds arrive are counted from the submission date, ${d}.`,
    fromEval: (d: string) => `Days until funds arrive are counted from the assessment date, ${d}.`,
    arSnap: (n: number, late: number) => `Open receivables (${many(n, 'invoice')}, ${late} overdue)`,
    apSnap: (n: number, late: number) => `Open payables (${many(n, 'invoice')}, ${late} overdue)`,
    orders: (n: number) => `Signed orders (${n})`,
    none: 'None',
    orderRows: (id: string, n: number) => `${id}, ${many(n, 'order')}`,
    orderHow: 'Total contract value',
    cic: 'CIC debt group',
    cicShown: (cic: number, overdue: boolean) => `Group ${cic} · ${overdue ? 'overdue debt' : 'no overdue debt'}`,
    cicHow: 'Taken directly (simulated CIC check)',
    collateral: 'Collateral',
    collateralShown: (kind: string, v: string) => `${nameOf('collateral', kind)} · ${v}`,
    direct: 'Taken directly',
    docs: 'Common documents on file',
    docsShown: (have: number, n: number) => `${have} of ${n} on file`,
    docsRows: (id: string, n: number) => `${id}, ${many(n, 'document')}`,
    docsHow: 'Count of documents with status co_san',
    start: 'Start of the count of days until funds arrive',
    startRows: (submit: boolean) => (submit ? 'submission date entered by the accountant' : 'assessment date'),
    startHow: "The team's assumption while there is no submission date",
  },
  vi: {
    b0: 'Tiền khả dụng hôm nay',
    deficit: 'Khoản thiếu thật, chưa cộng mức nên giữ',
    minB: 'Số dư thấp nhất trong 26 tuần',
    firstNeg: 'Tuần đầu tiên số dư âm',
    buffer: 'Mức nên giữ trong tài khoản',
    need: 'Số tiền cần chuẩn bị, đã gồm mức nên giữ',
    critical: 'Ngày có khoản chi lớn',
    arOpen: 'Phải thu còn mở',
    apOpen: 'Phải trả còn mở',
    unused: 'Hạn mức còn trống',
    debt: 'Dư nợ hiện có',
    amount: 'Số tiền đề xuất',
    interest: 'Chi phí lãi ước tính',
    fee: 'Phí ước tính',
    cost: 'Tổng chi phí ước tính',
    repayDate: 'Ngày nguồn trả nợ thu về',
    weekly: 'Số dư từng tuần chỉ lấy từ file dự báo tuần; sổ phải thu, phải trả dùng để giải thích và gọi tên nguồn trả nợ.',
    bufferRule: (days: number, min: string) =>
      `Mức nên giữ là số lớn hơn giữa ${days}/30 chi phí vận hành tháng và ${min}; tham số đề xuất, chỉnh ở Vận hành.`,
    line: 'Hạn mức hiện có được duy trì suốt 26 tuần.',
    critAssumed: 'Dữ liệu không có ngày chi lớn: tạm lấy ngày đầu tuần âm đầu tiên.',
    critTaken: (n: number) => `Ngày chi lớn lấy từ hồ sơ; chủ tự xoay thêm được ${n} ngày.`,
    critNone: 'Dữ liệu không có ngày chi lớn và không tuần nào âm.',
    fromSubmit: (d: string) => `Đếm ngày tiền về từ ngày nộp hồ sơ ${d}.`,
    fromEval: (d: string) => `Đếm ngày tiền về từ ngày đánh giá ${d}.`,
    arSnap: (n: number, late: number) => `Phải thu còn mở (${n} hóa đơn, ${late} quá hạn)`,
    apSnap: (n: number, late: number) => `Phải trả còn mở (${n} hóa đơn, ${late} quá hạn)`,
    orders: (n: number) => `Đơn hàng đã ký (${n})`,
    none: 'Không có',
    orderRows: (id: string, n: number) => `${id}, ${n} đơn`,
    orderHow: 'Tổng giá trị hợp đồng',
    cic: 'Nhóm nợ CIC',
    cicShown: (cic: number, overdue: boolean) => `Nhóm ${cic} · ${overdue ? 'có' : 'không'} nợ quá hạn`,
    cicHow: 'Lấy trực tiếp (tra CIC giả lập)',
    collateral: 'Tài sản bảo đảm',
    collateralShown: (kind: string, v: string) => `${kind.replace(/_/g, ' ')} · ${v}`,
    direct: 'Lấy trực tiếp',
    docs: 'Giấy tờ chung có sẵn',
    docsShown: (have: number, n: number) => `${have}/${n} có sẵn`,
    docsRows: (id: string, n: number) => `${id}, ${n} giấy tờ`,
    docsHow: 'Đếm giấy tờ có trạng thái co_san',
    start: 'Ngày bắt đầu đếm ngày tiền về',
    startRows: (submit: boolean) => (submit ? 'ngày nộp hồ sơ kế toán nhập' : 'ngày đánh giá'),
    startHow: 'Giả định của team khi chưa có ngày nộp hồ sơ',
  },
});

/** Health screen: B(0), the factual deficit apart from the buffer, the need, the dates [ASM §6.2-Forecast]. */
export function healthKpis(r: Pick<Evaluated, 'cf' | 'an'>): TracedItem[] {
  const cf = r.cf.traced, an = r.an.traced, t = T();
  return [
    item('b0', t.b0, cf.b0),
    item('deficit', t.deficit, cf.deficit),
    item('minB', t.minB, cf.minB),
    item('firstNeg', t.firstNeg, cf.firstNeg),
    item('buffer', t.buffer, cf.buffer),
    item('need', t.need, cf.need),
    item('critical', t.critical, cf.critical),
    item('arOpen', t.arOpen, an.arOpen),
    item('apOpen', t.apOpen, an.apOpen),
    item('unused', t.unused, an.unused),
    item('debt', t.debt, an.debt),
  ];
}

/** Dossier: the need, then amount, cost and repayment date of the lead option [ASM §6.2-Recommend]. */
export function dossierKpis(r: Pick<Evaluated, 'cf' | 'top'>): TracedItem[] {
  const t = r.top?.traced, L = T();
  return [
    item('need', L.need, r.cf.traced.need),
    ...(t
      ? [
          item('amount', L.amount, t.amount),
          item('interest', L.interest, t.interest),
          item('fee', L.fee, t.fee),
          item('cost', L.cost, t.cost),
          item('repayDate', L.repayDate, t.repayDate),
        ]
      : []),
  ];
}

/** What the forecast assumes, in the prototype's words (assumptions of ref/prototype/main_logic.js). */
export function assumptions(r: Pick<Evaluated, 'c' | 'cf' | 'P'>): string[] {
  const { c, cf, P } = r, t = T();
  return [
    t.weekly,
    t.bufferRule(P.bufferDays, short(P.bufferMin)),
    t.line,
    cf.criticalAssumed ? t.critAssumed : cf.critical ? t.critTaken(Number(c.so_ngay_co_the_tu_xoay) || 0) : t.critNone,
    P.submitDate ? t.fromSubmit(dmy(P.submitDate)) : t.fromEval(dmy(P.evalDate)),
  ];
}

/** M2: the inputs the accountant confirms before the run, each with its source. */
export function snapshotItems(data: CaseData, cx: CaseContext, an: CaseMetrics, cf: CashFlow, P: Params): TracedItem[] {
  const id = data.case.sme_id;
  const late = (rows: { trang_thai: string }[]) => rows.filter((r) => r.trang_thai === 'qua_han').length;
  const orders = cx.so.reduce((s, o) => s + Number(o.gia_tri_hop_dong_vnd || 0), 0);
  const have = data.docs.filter((d) => d.trang_thai === 'co_san').length;
  const caseCol = (column: string) => ({ table: 'working_capital_cases' as const, column, rows: id });
  const t = T();
  return [
    item('b0', t.b0, cf.traced.b0),
    item('arOpen', t.arSnap(cx.arOpen.length, late(cx.arOpen)), an.traced.arOpen),
    item('apOpen', t.apSnap(cx.apOpen.length, late(cx.apOpen)), an.traced.apOpen),
    item('orders', t.orders(cx.so.length), traced(orders, cx.so.length ? short(orders) : t.none,
      { table: 'sales_orders', column: 'gia_tri_hop_dong_vnd', rows: t.orderRows(id, cx.so.length) }, t.orderHow)),
    item('unused', t.unused, an.traced.unused),
    item('debt', t.debt, an.traced.debt),
    item('cic', t.cic, traced(an.cic, t.cicShown(an.cic, an.overdue), caseCol('nhom_no_cic, no_qua_han'), t.cicHow)),
    item('collateral', t.collateral, traced(an.collateralValue,
      an.collateral === 'khong' ? t.none : t.collateralShown(an.collateral, short(an.collateralValue)), caseCol('loai_tsbd, gia_tri_tsbd_vnd'), t.direct)),
    item('docs', t.docs, traced(have, t.docsShown(have, data.docs.length),
      { table: 'credit_file_items', column: 'trang_thai', rows: t.docsRows(id, data.docs.length) }, t.docsHow)),
    item('submitDate', t.start, traced(P.submitDate || P.evalDate, dmy(P.submitDate || P.evalDate),
      { table: 'params', column: P.submitDate ? 'submitDate' : 'evalDate', rows: t.startRows(!!P.submitDate) }, t.startHow)),
  ];
}
