import { DatabaseSync } from 'node:sqlite';
import { datasetPath } from '@biz/data';
import { describe, expect, it } from 'vitest';
import { healthFacts } from '../facts.ts';
import { evalCase, SITUATIONS } from '../test-support.ts';
import { checkBanned, checkCodes, checkNumbers, DISCLAIMER, fold, guardText, leaks, mask, maskDict, withDisclaimer } from './index.ts';

// The DATA_MAPPING §10 fields, read here with plain SQL so the test does not reuse maskDict's queries.
function rawPii(smeId: string): string[] {
  const db = new DatabaseSync(datasetPath(), { readOnly: true });
  const col = (sql: string) => (db.prepare(sql).all(smeId) as Record<string, string>[]).flatMap((r) => Object.values(r)).filter(Boolean);
  const out = [
    ...col('SELECT ten_doanh_nghiep, ma_so_thue_gia_lap FROM working_capital_cases WHERE sme_id = ?'),
    ...col('SELECT ten_doanh_nghiep, ma_so_thue_gia_lap FROM sme_profiles WHERE sme_id = ?'),
    ...col('SELECT so_tai_khoan_gia_lap FROM bank_accounts WHERE sme_id = ?'),
    ...col('SELECT ten_khach_hang FROM accounts_receivable WHERE sme_id = ?'),
    ...col('SELECT ten_khach_hang FROM sales_orders WHERE sme_id = ?'),
    ...col('SELECT ten FROM customers WHERE sme_id = ?'),
    ...col('SELECT ten_nha_cung_cap FROM accounts_payable WHERE sme_id = ?'),
    ...col('SELECT ten FROM suppliers WHERE sme_id = ?'),
    ...col(`SELECT doi_tac, noi_dung FROM bank_transactions WHERE sme_id = ? AND loai IN ('thu_khach_hang', 'chi_nha_cung_cap')`),
  ];
  db.close();
  return [...new Set(out)];
}

describe('mask [ASM §6.4-P4]', () => {
  it.each(SITUATIONS)('%s: every DATA_MAPPING §10 field is masked, in any case or without diacritics', (id) => {
    const dict = maskDict(id);
    const values = rawPii(id);
    expect(values.length).toBeGreaterThan(5);
    const text = values.join(' | ');
    const variants = [text, text.toUpperCase(), fold(text)];
    for (const v of variants) {
      const masked = mask(v, dict);
      expect(leaks(masked, dict)).toEqual([]);
      for (const raw of values.filter((x) => !/^\d+$/.test(x))) expect(fold(masked)).not.toContain(fold(raw));
      for (const raw of values.filter((x) => /^\d+$/.test(x))) expect(masked).not.toContain(raw);
    }
    expect(mask(text, dict)).toContain(id); // company -> its case code
    expect(mask(text, dict)).toMatch(/KH-\d+/);
    expect(mask(text, dict)).toMatch(/NCC-\d+/);
  });

  it('keeps the rest of the text and maps a name to its own code', () => {
    const dict = { 'Công ty TNHH Việt An Đồng Bằng': 'SME0009', 'Việt An Đồng Bằng': 'SME0009', 'Khách hàng siêu thị chuỗi 01': 'KH-01' };
    expect(mask('Công ty TNHH Việt An Đồng Bằng nợ? Không, khách hàng siêu thị chuỗi 01 nợ 3 tỷ.', dict))
      .toBe('SME0009 nợ? Không, KH-01 nợ 3 tỷ.');
    expect(mask('viet an dong bang', dict)).toBe('SME0009');
    expect(mask('Mã số thuế SYN0000009', {})).toBe('Mã số thuế [MST]');
  });
});

describe('checkNumbers [ASM §6.4-P5]', () => {
  const facts = healthFacts(evalCase('SME0009'));

  it('accepts figures quoted as computed, in another unit or as a positive shortfall', () => {
    const text = 'Thiếu 4,96 tỷ từ tuần 24/12–30/12, cần 5,31 tỷ (5.306.000.000 đồng), mức nên giữ 346 tr, 17 tuần, chi lớn 25/12/2026, 26 tuần, 14 ngày, KH-01.';
    expect(checkNumbers(text, facts)).toEqual([]);
  });

  it('catches invented amounts, dates, counts and percentages', () => {
    expect(checkNumbers('Anh/chị cần chuẩn bị 6 tỷ.', facts)).toEqual(['6 tỷ']);
    expect(checkNumbers('Cần 5,4 tỷ.', facts)).toEqual(['5,4 tỷ']);
    expect(checkNumbers('Số dư âm từ 20/12.', facts)).toEqual(['20/12']);
    expect(checkNumbers('Còn 12 ngày nữa.', facts)).toEqual(['12']);
    expect(checkNumbers('Lãi suất 9,5%/năm.', facts)).toEqual(['9,5%']);
    expect(checkNumbers('Chênh lệch 350 tr.', facts)).toEqual(['350 tr']);
  });

  // P12 finding 6, with 5,31 tỷ, 10,4% and 25/12/2026 given.
  const given = [
    { value: 5_306_000_000, display: '5,31 tỷ' }, { value: 0.104, display: '10,4%/năm' }, { value: '2026-12-25', display: '25/12/2026' },
  ];

  it('catches amounts and percentages written in words', () => {
    expect(checkNumbers('Anh cần năm tỷ ba trăm triệu.', given)).toEqual(['năm tỷ', 'trăm triệu']);
    expect(checkNumbers('Lãi khoảng mười phần trăm, phí hai triệu.', given)).toEqual(['mười phần trăm', 'hai triệu']);
    expect(checkNumbers('Tỷ lệ thu nợ trong năm tỷ lệ thuận với doanh thu, lãi 10,4%/năm.', given)).toEqual([]);
    // P12 second pass: vague amounts are figures with no source too.
    expect(checkNumbers('Anh cần vài tỷ, khoảng mấy trăm triệu, hay vài chục triệu.', given)).toEqual(['vài tỷ', 'trăm triệu', 'chục triệu']);
  });

  it('accepts a figure only at the precision of its display or finer', () => {
    expect(checkNumbers('Anh cần khoảng 5 tỷ.', given)).toEqual(['5 tỷ']);
    expect(checkNumbers('Lãi 10%.', given)).toEqual(['10%']);
    expect(checkNumbers('Cần 5,3 tỷ.', given)).toEqual(['5,3 tỷ']);
    expect(checkNumbers('Cần 5,31 tỷ (5.306.000.000 đồng), lãi 10,4%, chi ngày 25/12/2026.', given)).toEqual([]);
    expect(checkNumbers('Anh cần 6 tỷ, lãi 12%, từ 20/12, ngày 15 tháng 12.', given)).toEqual(['20/12', '6 tỷ', '12%', '15', '12']);
  });
});

describe('checkBanned and checkCodes [ASM §6.4-P2]', () => {
  it.each([
    'Khoản vay đã được phê duyệt.', 'KHOẢN VAY ĐÃ ĐƯỢC PHÊ DUYỆT', 'khoan vay da duoc phe duyet', 'Anh chị chắc chắn được vay.',
    'Ngân hàng sẽ GIẢI NGÂN ngày 15/12.', 'giai-ngan ngay', 'Hồ sơ đã duyệt khoản vay.', 'Mời anh ký hợp đồng.', 'Ky  hop  dong ngay', 'Your loan is approved.',
    // P12 finding 4: these slipped through before the list moved to @biz/contracts.
    'Hồ sơ đã được thông qua.', 'Anh vay được 5,31 tỷ.', 'Ngân hàng đồng ý cho vay 5,31 tỷ.', 'VPBank sẽ cấp vốn 5,31 tỷ.', 'Khoản vay được chấp thuận.',
    'Hồ sơ đủ để ký kết hợp đồng tín dụng.', 'đã được approve', 'Your loan is granted', 'Anh được cấp hạn mức 5 tỷ',
  ])('blocks "%s"', (text) => {
    expect(checkBanned(text).length).toBeGreaterThan(0);
  });

  it('lets plain advice through', () => {
    expect(checkBanned(`Đề xuất vay khoảng 5,31 tỷ, tiền về khoảng 13/12/2026. Chuyên viên đã xem lại lời tư vấn. ${DISCLAIMER}`)).toEqual([]);
  });

  it('finds internal codes but keeps KH-/NCC- codes', () => {
    expect(checkCodes('Hồ sơ SME0009 âm ở T4 (§AppA-7), hóa đơn AR-SME0009-0059')).toEqual(['SME0009', 'T4', '§', 'AR-SME0009-0059']);
    expect(checkCodes('Hóa đơn của khách KH-01 và NCC-02')).toEqual([]);
  });
});

describe('guardText', () => {
  it('reports each failing check', () => {
    const v = guardText('Công ty Việt An được vay 6 tỷ ở T4.', { allowed: [], dict: { 'Việt An': 'SME0009' }, customer: true });
    expect(v.pass).toBe(false);
    expect(v.failures.map((f) => f.check).sort()).toEqual(['banned', 'banned', 'mask', 'numbers']);
  });

  it('skips banned words and codes for RM-only text', () => {
    expect(guardText('Kế toán hỏi về giải ngân ở T4.', { allowed: [{ value: 4, display: '' }], dict: {}, customer: false }).pass).toBe(true);
  });

  it('adds the disclaimer once', () => {
    expect(withDisclaimer('Dạ có.')).toBe(`Dạ có. ${DISCLAIMER}`);
    expect(withDisclaimer(`Dạ có. ${DISCLAIMER}`)).toBe(`Dạ có. ${DISCLAIMER}`);
  });
});
