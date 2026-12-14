import { LlmCall } from '@biz/contracts';
import { describe, expect, it } from 'vitest';
import { explainHealth } from '../explain-health/index.ts';
import { completion, evalCase, liveLlm, TEST_CONFIG } from '../test-support.ts';
import { createBudget, createLlm, llmConfig } from './index.ts';

const health = { title: 'Có thể thiếu tiền', sentences: ['Số dư xuống âm từ tuần 24/12–30/12.', 'Anh/chị cần chuẩn bị khoảng 5,31 tỷ.'] };
const ev = evalCase('SME0009');

describe('client request', () => {
  it('sends models [primary, ...fallbacks], limits, schema, and only the X-Title app header', async () => {
    const { llm, sent } = liveLlm(() => completion(health));
    await explainHealth(ev, { llm, caseId: 'SME0009' });
    const [s] = sent;
    expect(s!.url).toBe('https://openrouter.test/api/v1/chat/completions');
    expect(s!.body.models).toEqual(TEST_CONFIG.models);
    expect(s!.body).toMatchObject({ model: TEST_CONFIG.models[0], temperature: 0.2, max_tokens: 800 });
    expect(s!.body.response_format).toMatchObject({ type: 'json_schema', json_schema: { name: 'explainHealth', strict: true } });
    expect(Object.keys(s!.headers).sort()).toEqual(['Authorization', 'Content-Type', 'X-Title']);
    expect(s!.headers['X-Title']).toBe('Biziness');
    expect(s!.body.user).toBeUndefined();
  });

  it('reads LLM_* settings; no key or LLM_MODE=mock means mock mode', () => {
    const c = llmConfig({ OPENROUTER_API_KEY: 'k', LLM_MODEL: 'a/b', LLM_FALLBACK_MODELS: 'c/d, e/f', LLM_TIMEOUT_MS: '5000', LLM_MODE: 'live' });
    expect(c).toMatchObject({ models: ['a/b', 'c/d', 'e/f'], timeoutMs: 5000, mode: 'live', baseUrl: 'https://openrouter.ai/api/v1' });
    expect(createLlm({ config: { ...c, apiKey: '' } }).mode).toBe('mock');
    expect(createLlm({ config: { ...c, mode: 'mock' } }).mode).toBe('mock');
  });
});

describe('fallback, timeout, errors', () => {
  it('primary model fails: OpenRouter answers with a fallback, the LlmCall says so', async () => {
    // The fake plays OpenRouter: primary errors, so the next entry of `models` answers.
    const { llm, calls } = liveLlm((s) => completion(health, { model: s.body.models[1] }));
    const r = await explainHealth(ev, { llm, caseId: 'SME0009' });
    expect(r.call).toMatchObject({ model: 'fallback/model-a', fallbackUsed: true, usedTemplate: false, mode: 'live' });
    expect(r.output).toEqual(health);
    expect(calls).toHaveLength(1);
    expect(LlmCall.safeParse(calls[0]).success).toBe(true);
  });

  it('a free variant of the primary is not counted as a fallback', async () => {
    const { llm } = liveLlm(() => completion(health, { model: 'primary/model' }));
    expect((await explainHealth(ev, { llm, caseId: 'SME0009' })).call.fallbackUsed).toBe(false);
  });

  it('timeout: the code-written sentence is used', async () => {
    const { llm } = liveLlm(() => new Promise<never>(() => {}), { timeoutMs: 30 }); // never answers
    const r = await explainHealth(ev, { llm, caseId: 'SME0009' });
    expect(r.call.usedTemplate).toBe(true);
    expect(r.call.error).toMatch(/^TIMEOUT/);
    expect(r.output.title).toBe('Có thể thiếu tiền từ tuần 24/12');
  });

  it('HTTP error from every model: template, error recorded without the key', async () => {
    const { llm } = liveLlm(() => new Response(JSON.stringify({ error: { code: 429, message: 'Rate limited' } }), { status: 429 }));
    const r = await explainHealth(ev, { llm, caseId: 'SME0009' });
    expect(r.call).toMatchObject({ usedTemplate: true, error: 'HTTP 429: Rate limited' });
    expect(JSON.stringify(r.call)).not.toContain(TEST_CONFIG.apiKey);
  });
});

describe('budget and usage [cost cap]', () => {
  it('adds usage.cost and stops calling once LLM_BUDGET_USD is reached', async () => {
    const { llm, sent, calls } = liveLlm(() => completion(health, { cost: 0.006 }), { budgetUsd: 0.01 });
    await explainHealth(ev, { llm, caseId: 'SME0009' });
    await explainHealth(ev, { llm, caseId: 'SME0009' });
    expect(llm.spentUsd()).toBeCloseTo(0.012);
    const third = await explainHealth(ev, { llm, caseId: 'SME0009' });
    expect(sent).toHaveLength(2);
    expect(third.call).toMatchObject({ usedTemplate: true, costUsd: 0 });
    expect(third.call.error).toMatch(/^BUDGET_EXCEEDED/);
    expect(calls.map((c) => [c.tokensIn, c.tokensOut, c.costUsd])).toEqual([[120, 40, 0.006], [120, 40, 0.006], [0, 0, 0]]);
  });

  // P12 finding 17: one cap for every run of the process; a call reserves before it goes out.
  it('runs sharing one budget never pass the cap together', async () => {
    let release!: () => void;
    const gate = new Promise<void>((ok) => (release = ok));
    let fetched = 0;
    const fetch = (async () => {
      fetched++;
      await gate;
      return new Response(JSON.stringify(completion(health, { cost: 0.004 })), { status: 200 });
    }) as typeof globalThis.fetch;
    const budget = createBudget(0.01, 0.0098); // $0.0098 already spent, as the store says after a restart
    const [a, b] = [createLlm({ config: TEST_CONFIG, budget, fetch }), createLlm({ config: TEST_CONFIG, budget, fetch })];
    const pending = [a.chat({ messages: [] }), b.chat({ messages: [] })];
    release();
    const replies = await Promise.all(pending);
    expect(fetched).toBe(1);
    expect(replies.map((r) => (r.ok ? 'ok' : r.error.split(':')[0]))).toEqual(['ok', 'BUDGET_EXCEEDED']);
    expect([a.spentUsd(), b.spentUsd(), budget.spentUsd()].map((x) => x.toFixed(4))).toEqual(['0.0138', '0.0138', '0.0138']);
  });

  it('counts spend recorded before a restart', async () => {
    let fetched = 0;
    const fetch = (async () => { fetched++; throw new Error('must not be called'); }) as typeof globalThis.fetch;
    const capped = createLlm({ config: { ...TEST_CONFIG, budgetUsd: 2 }, spentUsd: 2, fetch });
    const r = await capped.chat({ messages: [] });
    expect(r.ok ? '' : r.error).toMatch(/^BUDGET_EXCEEDED/);
    expect(fetched).toBe(0);
  });
});
