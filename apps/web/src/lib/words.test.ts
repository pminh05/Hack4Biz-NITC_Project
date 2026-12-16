import { findCodes } from '@biz/contracts';
import { expect, test } from 'vitest';
import { persona, plain, productName, sourceWords } from './words.ts';

// RM and Ops read engine strings without internal codes [ASM §6.4-P4]: cases by persona, products by name,
// masks as letters, weeks by date.

const weeks = [{ k: 21, start: '2027-04-22', end: '2027-04-28' }, { k: 4, start: '2026-12-24', end: '2026-12-30' }];

test('cases go by persona and products by name', () => {
  expect(persona('SME0009')).toBe('Anh Minh');
  expect(persona('SME9999')).toBe('Hồ sơ khác');
  expect(productName('P-MB-WC')).toBe('Vay vốn lưu động ngắn hạn có bảo đảm');
});

test('engine strings lose their codes', () => {
  const cases = [
    ['Dòng tiền tự hồi phục trên buffer ở T21', 'Dòng tiền tự hồi phục trên mức nên giữ từ tuần 22/04'],
    ['Đứng đầu: P-MB-WC > P-VPB-REV', 'Đứng đầu: Vay vốn lưu động ngắn hạn có bảo đảm > Vay vốn lưu động tuần hoàn'],
    ['AR-SME0009-0059 của KH-01', 'hóa đơn phải thu của khách hàng A'],
    ['Riêng (ASSUMPTION)', 'Riêng (giả định)'],
    ['Thiếu nguồn trả (§2-Q4) ở T4', 'Thiếu nguồn trả từ tuần 24/12'],
    ['Khóa SME1136 khi chưa duyệt: AWAITING_RM', 'Khóa hồ sơ chị Hoa khi chưa duyệt: chờ chuyên viên duyệt'],
    ['Đây là tư vấn, chưa phải quyết định cấp tín dụng, phủ 100%', 'Đây là tư vấn, chưa phải quyết định cho vay, đáp ứng 100%'],
  ] as const;
  for (const [raw, said] of cases) {
    expect(plain(raw, weeks)).toBe(said);
    expect(findCodes(plain(raw, weeks))).toEqual([]);
  }
});

test('a figure\'s source in words: table and columns named, the case id dropped, week numbers said, dates kept', () => {
  expect(sourceWords({ table: 'weekly_cashflow_forecast', column: 'thu_ky_vong_vnd, chi_ky_vong_vnd', rows: 'SME0009, tuần 1–26' }))
    .toBe('Dự báo dòng tiền theo tuần: thu dự kiến, chi dự kiến · cả 26 tuần dự báo');
  expect(sourceWords({ table: 'weekly_cashflow_forecast', column: 'ngay_ket_thuc', rows: 'doanh nghiệp, tuần 21' }))
    .toBe('Dự báo dòng tiền theo tuần: ngày cuối tuần · doanh nghiệp, tuần thứ 21');
  expect(sourceWords({ table: 'weekly_cashflow_forecast', column: 'so_du_cuoi_vnd', rows: 'tuần 22/12–28/12' }))
    .toBe('Dự báo dòng tiền theo tuần: số dư cuối tuần · tuần 22/12–28/12');
  expect(plain('hạn mức chưa dùng (A-11); làm tròn')).toBe('hạn mức chưa dùng; làm tròn');
});
