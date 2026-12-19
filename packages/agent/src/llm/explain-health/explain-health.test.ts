import { HealthExplanation, inLang, LlmCall } from '@biz/contracts';
import { describe, expect, it } from 'vitest';
import { completion, evalCase, evalCaseEn, liveLlm, mockLlm, SITUATIONS } from '../test-support.ts';
import { explainHealth } from './index.ts';

describe('explainHealth [ASM §2-Q1] [ASM §2-Q2]', () => {
  it.each(SITUATIONS)('%s mock mode: code-written explanation, passes the guard, no network', async (id) => {
    const { llm, calls } = mockLlm();
    const r = await explainHealth(evalCase(id), { llm, caseId: id });
    expect(HealthExplanation.safeParse(r.output).success).toBe(true);
    expect(r.call).toMatchObject({ job: 'explainHealth', caseId: id, mode: 'mock', model: 'mock', usedTemplate: true, promptVersion: 'explain-health@1.0.0' });
    expect(r.call.guard).toEqual({ pass: true, failures: [] });
    expect(calls).toEqual([r.call]);
    expect(LlmCall.safeParse(r.call).success).toBe(true);
  });

  it('SME0007: says the balance never recovers and the date is assumed', async () => {
    const { llm } = mockLlm();
    const text = (await explainHealth(evalCase('SME0007'), { llm, caseId: 'SME0007' })).output.sentences.join(' ');
    expect(text).toContain('chưa trở lại dương trong 26 tuần');
    expect(text).toContain('tạm tính');
  });

  it('live: a clean answer is used as written', async () => {
    const out = { title: 'Sắp thiếu tiền từ tuần 17/12–23/12', sentences: ['Số dư xuống âm từ tuần 17/12–23/12, thấp nhất −3,16 tỷ.', 'Anh/chị cần chuẩn bị khoảng 4,04 tỷ, đã gồm mức nên giữ 877 tr.'] };
    const { llm, sent } = liveLlm(() => completion(out));
    const r = await explainHealth(evalCase('SME1091'), { llm, caseId: 'SME1091' });
    expect(r.output).toEqual(out);
    expect(r.call).toMatchObject({ usedTemplate: false, guard: { pass: true }, tokensIn: 120, tokensOut: 40 });
    const user = sent[0]!.body.messages[1].content as string;
    expect(user).toContain('"display":"4,04 tỷ"');
    expect(user).not.toMatch(/SME1091|"value"|"formula"/); // the model sees display strings only
  });

  it.each([
    ['an invented number', ['Anh/chị cần chuẩn bị khoảng 4,5 tỷ.', 'Số dư âm 8 tuần.'], 'numbers'],
    ['a banned phrase', ['Anh/chị chắc chắn được vay 4,04 tỷ.', 'Số dư âm 8 tuần.'], 'banned'],
    ['an internal code', ['Số dư âm từ T3.', 'Số dư âm 8 tuần.'], 'banned'],
  ] as const)('live: %s falls back to the template and records why', async (_, sentences, check) => {
    const { llm, calls } = liveLlm(() => completion({ title: 'Thiếu tiền', sentences }));
    const r = await explainHealth(evalCase('SME1091'), { llm, caseId: 'SME1091' });
    expect(r.call.usedTemplate).toBe(true);
    expect(r.call.guard.pass).toBe(false);
    expect(r.call.guard.failures.map((f) => f.check)).toContain(check);
    expect(r.output.title).toBe('Có thể thiếu tiền từ tuần 17/12');
    expect(calls).toHaveLength(1);
  });

  // [ASM §6.4-P1] The owner reads health before the RM approves: whether to borrow is the advice, not health.
  it('live: a sentence about borrowing or the rate falls back to the template', async () => {
    for (const s of ['Anh/chị nên vay khoảng 4,04 tỷ để bù phần thiếu.', 'Có thể đi vay ngân hàng để qua 8 tuần âm.', 'Lãi suất hiện nay đang thấp.']) {
      const { llm } = liveLlm(() => completion({ title: 'Thiếu tiền', sentences: [s, 'Số dư âm 8 tuần.'] }));
      const r = await explainHealth(evalCase('SME1091'), { llm, caseId: 'SME1091' });
      expect([s, r.call.usedTemplate]).toEqual([s, true]);
      expect(r.call.guard.failures.map((f) => f.check)).toContain('schema');
    }
  });

  it('SME0119 (weeks under the buffer): the template states the facts, not whether to borrow', async () => {
    const { llm } = mockLlm();
    const r = await explainHealth(evalCase('SME0119'), { llm, caseId: 'SME0119' });
    expect([r.output.title, ...r.output.sentences].join(' ')).not.toMatch(/vay/);
    expect(r.call.guard.pass).toBe(true);
  });

  it('live: a reply that is not the schema falls back to the template', async () => {
    const { llm } = liveLlm(() => completion('Dạ, số dư sẽ âm.'));
    const r = await explainHealth(evalCase('SME1136'), { llm, caseId: 'SME1136' });
    expect(r.call).toMatchObject({ usedTemplate: true, guard: { pass: false, failures: [{ check: 'schema', detail: 'reply is not JSON' }] } });
  });

  it('live: a reply cut by max_tokens says so', async () => {
    const { llm } = liveLlm(() => completion('{"title":"Có thể thiếu tiền","sentences":["Số dư', { finish: 'length' }));
    const r = await explainHealth(evalCase('SME1136'), { llm, caseId: 'SME1136' });
    expect(r.call.guard.failures).toEqual([{ check: 'schema', detail: 'reply is not JSON (cut at LLM_MAX_TOKENS)' }]);
  });
});

describe('explainHealth in English (the default language)', () => {
  it('mock: the English prompt version and an English explanation', async () => {
    const ev = await evalCaseEn('SME1091');
    await inLang('en', async () => {
      const { llm } = mockLlm();
      const r = await explainHealth(ev, { llm, caseId: 'SME1091' });
      expect(r.call).toMatchObject({ promptVersion: 'explain-health@2.0.0', usedTemplate: true, guard: { pass: true } });
      expect(r.output.title).toBe('Cash may run short from the week of 17 Dec');
      expect(r.output.sentences[1]).toBe('With the recommended cash buffer of VND 877M, you need to prepare about VND 4.04B.');
    });
  });

  it('live: an English answer is used; a wrong figure or talk of borrowing falls back', async () => {
    const ev = await evalCaseEn('SME1091');
    await inLang('en', async () => {
      const good = { title: 'Cash may run short from 17 Dec', sentences: ['Your balance goes negative from the week of 17 Dec–23 Dec, at its lowest −VND 3.16B.', 'You need to prepare about VND 4.04B, including the cash buffer of VND 877M.'] };
      const r = await explainHealth(ev, { llm: liveLlm(() => completion(good)).llm, caseId: 'SME1091' });
      expect([r.call.usedTemplate, r.output]).toEqual([false, good]);
      for (const s of ['You need to prepare about VND 4.5B.', 'You should borrow VND 4.04B.']) {
        const bad = await explainHealth(ev, { llm: liveLlm(() => completion({ title: 'Short of cash', sentences: [s, 'The balance is negative for 8 weeks.'] })).llm, caseId: 'SME1091' });
        expect([s, bad.call.usedTemplate]).toEqual([s, true]);
      }
    });
  });
});
