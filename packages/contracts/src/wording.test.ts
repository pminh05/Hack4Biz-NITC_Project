import { describe, expect, it } from 'vitest';
import { findBanned, findCodes, fold } from './wording.ts';

// [ASM §6.4-P2] one list for the guard, the self-test, the console and the copy test.
describe('findBanned', () => {
  // The sentences of P12 finding 4 that slipped through the old lists, plus the ones it already caught.
  it.each([
    'Hồ sơ đã được thông qua.', 'Anh vay được 5,31 tỷ.', 'Ngân hàng đồng ý cho vay 5,31 tỷ.', 'VPBank sẽ cấp vốn 5,31 tỷ.',
    'Khoản vay được chấp thuận.', 'Hồ sơ đủ để ký kết hợp đồng tín dụng.', 'đã được approve', 'Your loan is granted',
    'Anh được cấp hạn mức 5 tỷ', 'Hồ sơ đã được thông qua, anh vay được 5 tỷ', 'VPBank chắc chắn cho vay.', 'VPBank sẽ cho vay anh.',
    'Khoản vay đã được phê duyệt.', 'KHOAN VAY DA DUOC PHE DUYET', 'Ngân hàng sẽ GIẢI NGÂN ngày 15/12.', 'giai-ngan ngay',
    'Mời anh ký   hợp đồng.', 'The bank approves it', 'Anh/chị vay được tối đa 5 tỷ', 'Doanh nghiệp có thể vay được ngay',
    // P12 second pass: RM notes the API stored for the customer.
    'Anh yên tâm, ngân hàng sẽ duyệt ngay', 'Hồ sơ duyệt rồi anh nhé', 'Ngân hàng đồng ý rồi', 'VPBank đồng ý với hồ sơ của chị',
    'Tuần sau anh nhận khoản vay', 'Chị sẽ nhận được tiền vay trước 25/12',
  ])('blocks "%s"', (text) => {
    expect(findBanned(text).length).toBeGreaterThan(0);
  });

  it.each([
    'Đây là tư vấn, chưa phải quyết định cấp tín dụng.', 'Lời tư vấn đang chờ chuyên viên duyệt lời tư vấn.', 'Duyệt lời tư vấn',
    'Lời tư vấn về vay được chuyên viên VPBank đọc lại trước khi gửi anh.', 'Rút vốn hạn mức (Ngân hàng đang cấp hạn mức)',
    'Đề xuất vay khoảng 5,31 tỷ, tiền về khoảng 13/12/2026. Chuyên viên đã xem lại lời tư vấn.', 'Thu tiền thông qua tài khoản VPBank.',
    'Điều kiện để vay được về sau', 'Dạ, lời tư vấn về vay đang chờ chuyên viên VPBank xem lại.', 'Chưa nên vay lúc này.',
  ])('allows "%s"', (text) => {
    expect(findBanned(text)).toEqual([]);
  });
});

describe('findCodes and fold', () => {
  it('finds internal codes but keeps the KH-, NCC- masks', () => {
    expect(findCodes('Hồ sơ SME0009 âm ở T4 (§AppA-7), đơn DH-SME1136-01')).toEqual(['SME0009', 'T4', '§', 'DH-SME1136-01']);
    expect(findCodes('Hóa đơn của khách KH-01 và NCC-02, tuần 24/12')).toEqual([]);
  });

  it('folds case and diacritics without changing the length', () => {
    expect(fold('Đồng Ý')).toBe('dong y');
    expect(fold('Việt An').length).toBe('Việt An'.normalize('NFC').length);
  });
});
