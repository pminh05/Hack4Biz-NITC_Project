import { inLang } from '@biz/contracts';
import { describe, expect, it } from 'vitest';
import { completion, liveLlm, mockLlm } from '../test-support.ts';
import { classifyFlag, flagTemplate } from './index.ts';

const dict = { 'Khách hàng siêu thị chuỗi 01': 'KH-01', 'Nhà cung cấp bao bì 02': 'NCC-02' };

describe('classifyFlag [ASM §6.4-P1]', () => {
  it.each([
    ['Hóa đơn của Khách hàng siêu thị chuỗi 01 ghi 3,2 tỷ, lệch với sổ là 2,9 tỷ.', 'so_lieu_sai', 'Kế toán báo: Hóa đơn của KH-01 ghi 3,2 tỷ, lệch với sổ là 2,9 tỷ.'],
    ['Chua co sao ke thang 11 cua Nha cung cap bao bi 02', 'thieu_du_lieu', 'Kế toán báo: Chua co sao ke thang 11 cua NCC-02'],
    ['Nhờ chuyên viên gọi lại cho tôi chiều nay.', 'khac', 'Kế toán báo: Nhờ chuyên viên gọi lại cho tôi chiều nay.'],
  ])('mock mode: "%s" -> %s, names masked', async (note, category, summary) => {
    const { llm } = mockLlm();
    const r = await classifyFlag(note, { llm, caseId: 'SME0009', dict });
    expect(r.output).toEqual({ category, summary });
    expect(r.call).toMatchObject({ job: 'classifyFlag', usedTemplate: true, guard: { pass: true } });
  });

  it('live: the note is masked before sending; an invented number falls back', async () => {
    const note = 'Khoản phải trả cho Nhà cung cấp bao bì 02 bị ghi trùng 450 tr.';
    const good = liveLlm(() => completion({ category: 'so_lieu_sai', summary: 'Khoản phải trả cho NCC-02 bị ghi trùng 450 tr.' }));
    const r = await classifyFlag(note, { llm: good.llm, caseId: 'SME0009', dict });
    expect(r.call.usedTemplate).toBe(false);
    expect(good.sent[0]!.body.messages[1].content).not.toContain('Nhà cung cấp bao bì 02');
    expect(good.sent[0]!.body.messages[1].content).toContain('NCC-02');

    const bad = liveLlm(() => completion({ category: 'so_lieu_sai', summary: 'NCC-02 ghi trùng 500 tr.' }));
    const r2 = await classifyFlag(note, { llm: bad.llm, caseId: 'SME0009', dict });
    expect(r2.call.usedTemplate).toBe(true);
    expect(r2.output.category).toBe('so_lieu_sai');
  });

  it('template keeps a long note to one short line', () => {
    expect(flagTemplate('a'.repeat(300)).summary.length).toBeLessThanOrEqual(175);
    expect(flagTemplate('   ').summary).toBe('Kế toán báo: Không có nội dung');
  });
});

describe('classifyFlag in English (the default language)', () => {
  it.each([
    ["Khách hàng siêu thị chuỗi 01's invoice shows VND 3.2B in the file, but the books say VND 2.9B.", 'so_lieu_sai', "Accountant reports: KH-01's invoice shows VND 3.2B in the file, but the books say VND 2.9B."],
    ['The November bank statement is missing.', 'thieu_du_lieu', 'Accountant reports: The November bank statement is missing.'],
    ['Hóa đơn của Khách hàng siêu thị chuỗi 01 lệch với sổ.', 'so_lieu_sai', 'Accountant reports: Hóa đơn của KH-01 lệch với sổ.'],
    ['Please call me back this afternoon.', 'khac', 'Accountant reports: Please call me back this afternoon.'],
    ['   ', 'khac', 'Accountant reports: No content'],
  ])('mock mode: "%s" -> %s', (note, category, summary) =>
    inLang('en', async () => {
      const { llm } = mockLlm();
      const r = await classifyFlag(note, { llm, caseId: 'SME0009', dict });
      expect(r.output).toEqual({ category, summary });
      expect(r.call).toMatchObject({ promptVersion: 'classify-flag@2.0.0', usedTemplate: true, guard: { pass: true } });
    }));
});
