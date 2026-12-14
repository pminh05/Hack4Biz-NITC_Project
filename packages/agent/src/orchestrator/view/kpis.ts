// Labelled traced figures for the screens [ASM §6.4-P5] and the assumptions behind them. Labels are plain
// Vietnamese with no internal codes; every value keeps its table, column, rows and formula.
import type { CaseData, Params, TracedItem } from '@biz/contracts';
import type { CaseContext, CaseMetrics, CashFlow, Evaluated } from '../../steps/index.ts';
import { dmy, short, traced } from '../../steps/index.ts';

const item = (key: string, label: string, value: TracedItem['value']): TracedItem => ({ key, label, value });

/** Health screen: B(0), the factual deficit apart from the buffer, the need, the dates [ASM §6.2-Forecast]. */
export function healthKpis(r: Pick<Evaluated, 'cf' | 'an'>): TracedItem[] {
  const cf = r.cf.traced, an = r.an.traced;
  return [
    item('b0', 'Tiền khả dụng hôm nay', cf.b0),
    item('deficit', 'Khoản thiếu thật, chưa cộng mức nên giữ', cf.deficit),
    item('minB', 'Số dư thấp nhất trong 26 tuần', cf.minB),
    item('firstNeg', 'Tuần đầu tiên số dư âm', cf.firstNeg),
    item('buffer', 'Mức nên giữ trong tài khoản', cf.buffer),
    item('need', 'Số tiền cần chuẩn bị, đã gồm mức nên giữ', cf.need),
    item('critical', 'Ngày có khoản chi lớn', cf.critical),
    item('arOpen', 'Phải thu còn mở', an.arOpen),
    item('apOpen', 'Phải trả còn mở', an.apOpen),
    item('unused', 'Hạn mức còn trống', an.unused),
    item('debt', 'Dư nợ hiện có', an.debt),
  ];
}

/** Dossier: the need, then amount, cost and repayment date of the lead option [ASM §6.2-Recommend]. */
export function dossierKpis(r: Pick<Evaluated, 'cf' | 'top'>): TracedItem[] {
  const t = r.top?.traced;
  return [
    item('need', 'Số tiền cần chuẩn bị, đã gồm mức nên giữ', r.cf.traced.need),
    ...(t
      ? [
          item('amount', 'Số tiền đề xuất', t.amount),
          item('interest', 'Chi phí lãi ước tính', t.interest),
          item('fee', 'Phí ước tính', t.fee),
          item('cost', 'Tổng chi phí ước tính', t.cost),
          item('repayDate', 'Ngày nguồn trả nợ thu về', t.repayDate),
        ]
      : []),
  ];
}

/** What the forecast assumes, in the prototype's words (assumptions of ref/prototype/main_logic.js). */
export function assumptions(r: Pick<Evaluated, 'c' | 'cf' | 'P'>): string[] {
  const { c, cf, P } = r;
  return [
    'Số dư từng tuần chỉ lấy từ file dự báo tuần; sổ phải thu, phải trả dùng để giải thích và gọi tên nguồn trả nợ.',
    `Mức nên giữ là số lớn hơn giữa ${P.bufferDays}/30 chi phí vận hành tháng và ${short(P.bufferMin)}; tham số đề xuất, chỉnh ở Vận hành.`,
    'Hạn mức hiện có được duy trì suốt 26 tuần.',
    cf.criticalAssumed ? 'Dữ liệu không có ngày chi lớn: tạm lấy ngày đầu tuần âm đầu tiên.'
      : cf.critical ? `Ngày chi lớn lấy từ hồ sơ; chủ tự xoay thêm được ${Number(c.so_ngay_co_the_tu_xoay) || 0} ngày.`
        : 'Dữ liệu không có ngày chi lớn và không tuần nào âm.',
    P.submitDate ? `Đếm ngày tiền về từ ngày nộp hồ sơ ${dmy(P.submitDate)}.` : `Đếm ngày tiền về từ ngày đánh giá ${dmy(P.evalDate)}.`,
  ];
}

/** M2: the inputs the accountant confirms before the run, each with its source. */
export function snapshotItems(data: CaseData, cx: CaseContext, an: CaseMetrics, cf: CashFlow, P: Params): TracedItem[] {
  const id = data.case.sme_id;
  const late = (rows: { trang_thai: string }[]) => rows.filter((r) => r.trang_thai === 'qua_han').length;
  const orders = cx.so.reduce((s, o) => s + Number(o.gia_tri_hop_dong_vnd || 0), 0);
  const have = data.docs.filter((d) => d.trang_thai === 'co_san').length;
  const caseCol = (column: string) => ({ table: 'working_capital_cases' as const, column, rows: id });
  return [
    item('b0', 'Tiền khả dụng hôm nay', cf.traced.b0),
    item('arOpen', `Phải thu còn mở (${cx.arOpen.length} hóa đơn, ${late(cx.arOpen)} quá hạn)`, an.traced.arOpen),
    item('apOpen', `Phải trả còn mở (${cx.apOpen.length} hóa đơn, ${late(cx.apOpen)} quá hạn)`, an.traced.apOpen),
    item('orders', `Đơn hàng đã ký (${cx.so.length})`, traced(orders, cx.so.length ? short(orders) : 'Không có',
      { table: 'sales_orders', column: 'gia_tri_hop_dong_vnd', rows: `${id}, ${cx.so.length} đơn` }, 'Tổng giá trị hợp đồng')),
    item('unused', 'Hạn mức còn trống', an.traced.unused),
    item('debt', 'Dư nợ hiện có', an.traced.debt),
    item('cic', 'Nhóm nợ CIC', traced(an.cic, `Nhóm ${an.cic} · ${an.overdue ? 'có' : 'không'} nợ quá hạn`, caseCol('nhom_no_cic, no_qua_han'), 'Lấy trực tiếp (tra CIC giả lập)')),
    item('collateral', 'Tài sản bảo đảm', traced(an.collateralValue,
      an.collateral === 'khong' ? 'Không có' : `${an.collateral.replace(/_/g, ' ')} · ${short(an.collateralValue)}`, caseCol('loai_tsbd, gia_tri_tsbd_vnd'), 'Lấy trực tiếp')),
    item('docs', 'Giấy tờ chung có sẵn', traced(have, `${have}/${data.docs.length} có sẵn`,
      { table: 'credit_file_items', column: 'trang_thai', rows: `${id}, ${data.docs.length} giấy tờ` }, 'Đếm giấy tờ có trạng thái co_san')),
    item('submitDate', 'Ngày bắt đầu đếm ngày tiền về', traced(P.submitDate || P.evalDate, dmy(P.submitDate || P.evalDate),
      { table: 'params', column: P.submitDate ? 'submitDate' : 'evalDate', rows: P.submitDate ? 'ngày nộp hồ sơ kế toán nhập' : 'ngày đánh giá' }, 'Giả định của team khi chưa có ngày nộp hồ sơ')),
  ];
}
