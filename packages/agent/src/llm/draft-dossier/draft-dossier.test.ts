import { DossierDraft, inLang } from '@biz/contracts';
import { describe, expect, it } from 'vitest';
import { DISCLAIMER, disclaimer } from '../guard/index.ts';
import { completion, evalCase, evalCaseEn, liveLlm, mockLlm, SITUATIONS } from '../test-support.ts';
import { draftDossier } from './index.ts';

describe('draftDossier [ASM §6.2-Recommend]', () => {
  it.each(SITUATIONS)('%s mock mode: rationale, risks, benefits, RM note; passes the guard; ends with the disclaimer', async (id) => {
    const { llm } = mockLlm();
    const r = await draftDossier(evalCase(id), { llm, caseId: id });
    expect(DossierDraft.safeParse(r.output).success).toBe(true);
    expect(r.output.risks.length).toBeGreaterThan(0);
    expect(r.output.benefits.length).toBeGreaterThan(0);
    expect(r.output.rationale.endsWith(DISCLAIMER)).toBe(true);
    expect(r.call).toMatchObject({ job: 'draftDossier', mode: 'mock', usedTemplate: true, guard: { pass: true } });
  });

  it('follows the verdict code chose: SME1136 order finance, SME0007 do not borrow', async () => {
    const { llm } = mockLlm();
    expect((await draftDossier(evalCase('SME1136'), { llm, caseId: 'SME1136' })).output.rationale).toContain('Tài trợ đơn hàng VPBank');
    const no = (await draftDossier(evalCase('SME0007'), { llm, caseId: 'SME0007' })).output;
    expect(no.rationale).toMatch(/^Chưa nên vay lúc này/);
    expect(no.rmNote).toContain('Phương án VPBank gần nhất'); // market case: VPBank option shown [ASM §6.3]
  });

  // P12 finding 8: the deadline and the day cash arrives are two ideas, each with its own start day.
  it('says the submission deadline and the arrival day as two sentences', async () => {
    const { llm } = mockLlm();
    const r = (await draftDossier(evalCase('SME0009'), { llm, caseId: 'SME0009' })).output.rationale;
    expect(r).toContain('Nộp trước 15/12/2026 thì tiền về kịp khoản chi 25/12/2026.');
    expect(r).toContain('Nếu nộp ngay ngày đánh giá 03/12/2026, tiền về khoảng 13/12/2026.');
    expect(r).not.toContain('nếu nộp hồ sơ trước');
    const later = { ...evalCase('SME0009'), P: { ...evalCase('SME0009').P, submitDate: '2026-12-10' } };
    const r2 = await draftDossier(later, { llm, caseId: 'SME0009' });
    expect(r2.output.rationale).toContain('Nếu nộp ngày 10/12/2026, tiền về khoảng');
    expect(r2.call.guard.pass).toBe(true);
  });

  it('live: clean draft is used and gets the disclaimer from code', async () => {
    const out = {
      rationale: 'Đề xuất Tài trợ đơn hàng VPBank, khoảng 3,89 tỷ, chi phí ước tính 129 tr.',
      risks: ['Phụ thuộc KH-01 trả tiền ngày 08/03/2027.'],
      benefits: ['Có tiền làm đơn trước ngày 23/12/2026.'],
      rmNote: 'Cần xác nhận lãi suất 11,1%/năm.',
    };
    const { llm } = liveLlm(() => completion(out));
    const r = await draftDossier(evalCase('SME1136'), { llm, caseId: 'SME1136' });
    expect(r.call.usedTemplate).toBe(false);
    expect(r.output).toEqual({ ...out, rationale: `${out.rationale} ${DISCLAIMER}` });
  });

  it('live: a draft implying the loan is granted, or with a made-up cost, falls back to the template', async () => {
    for (const rationale of ['Khoản vay 3,89 tỷ đã được phê duyệt, giải ngân ngày 15/12/2026.', 'Đề xuất vay 3,89 tỷ, chi phí chỉ 90 tr.']) {
      const { llm } = liveLlm(() => completion({ rationale, risks: [], benefits: [], rmNote: '' }));
      const r = await draftDossier(evalCase('SME1136'), { llm, caseId: 'SME1136' });
      expect(r.call.usedTemplate).toBe(true);
      expect(r.output.rationale).toMatch(/^Đề xuất Tài trợ đơn hàng VPBank \(VPBank\), khoảng 3,89 tỷ/);
    }
  });
});

describe('draftDossier in English (the default language)', () => {
  it.each(SITUATIONS)('%s mock mode: English draft, passes the guard, ends with the English disclaimer', async (id) => {
    const ev = await evalCaseEn(id);
    await inLang('en', async () => {
      const { llm } = mockLlm();
      const r = await draftDossier(ev, { llm, caseId: id });
      expect(r.call).toMatchObject({ promptVersion: 'draft-dossier@2.0.0', usedTemplate: true, guard: { pass: true } });
      expect(r.output.rationale.endsWith(disclaimer())).toBe(true);
      expect(disclaimer()).toBe('This is advice, not a lending decision.');
    });
  });

  it('SME1136: order financing, deadline and arrival as two sentences', async () => {
    const ev = await evalCaseEn('SME1136');
    await inLang('en', async () => {
      const r = (await draftDossier(ev, { llm: mockLlm().llm, caseId: 'SME1136' })).output.rationale;
      expect(r).toMatch(/^Recommended: VPBank order financing \(VPBank\), about VND 3\.89B, covering 100% of the funding need of VND 3\.89B/);
      expect(r).toContain('Submit by 11 Dec 2026 and funds arrive in time for the payment on 23 Dec 2026.');
      expect(r).toContain('If submitted right away, on the evaluation date 3 Dec 2026, funds arrive around 15 Dec 2026.');
    });
  });
});
