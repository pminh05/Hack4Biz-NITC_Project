// Test helpers: a fake OpenRouter (no network ever), and engine results for the sample cases.
import { inLang, type Evaluation, type LlmCall } from '@biz/contracts';
import { loadCase } from '@biz/data';
import { evaluate } from '../steps/evaluate.ts';
import { createLlm, type LlmConfig, type ToolCall } from './client/index.ts';
import { prototypeEvaluate } from './prototype.ts';

export const SITUATIONS = ['SME0009', 'SME1091', 'SME0007', 'SME1136'] as const;

export const TEST_CONFIG: LlmConfig = {
  apiKey: 'test-key-not-real',
  baseUrl: 'https://openrouter.test/api/v1',
  models: ['primary/model:free', 'fallback/model-a', 'fallback/model-b'],
  temperature: 0.2,
  maxTokens: 800,
  timeoutMs: 1000,
  budgetUsd: 1,
  mode: 'live',
};

const cache = new Map<string, Evaluation>();
export const evalCase = (id: string) => cache.get(id) ?? cache.set(id, prototypeEvaluate(loadCase(id))).get(id)!;
/** The engine's own result in English: its sentences (causes, reasons, details) are written in the language in force. */
export const evalCaseEn = (id: string): Promise<Evaluation> => inLang('en', () => evaluate(loadCase(id)));

/** One chat completion body, as OpenRouter returns it. */
export function completion(content: unknown, o: { model?: string; cost?: number; toolCalls?: ToolCall[]; finish?: string } = {}) {
  return {
    id: 'gen-test',
    model: o.model ?? TEST_CONFIG.models[0],
    choices: [{
      finish_reason: o.finish ?? (o.toolCalls ? 'tool_calls' : 'stop'),
      message: { role: 'assistant', content: o.toolCalls ? null : typeof content === 'string' ? content : JSON.stringify(content), tool_calls: o.toolCalls },
    }],
    usage: { prompt_tokens: 120, completion_tokens: 40, total_tokens: 160, cost: o.cost ?? 0.0001 },
  };
}

export type Sent = { url: string; headers: Record<string, string>; body: Record<string, any> };
type Handler = (sent: Sent, n: number) => unknown | Response | Promise<unknown | Response>;

/** A fetch that records each request and answers with the handler's JSON (or Response). */
export function fakeFetch(handler: Handler) {
  const sent: Sent[] = [];
  const fn = (async (url: string | URL | Request, init?: RequestInit) => {
    const s: Sent = { url: String(url), headers: init?.headers as Record<string, string>, body: JSON.parse(String(init?.body)) };
    sent.push(s);
    // Like real fetch: an aborted signal (LLM_TIMEOUT_MS) rejects with its reason.
    const out = await new Promise((resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal!.reason), { once: true });
      Promise.resolve(handler(s, sent.length)).then(resolve, reject);
    });
    return out instanceof Response ? out : new Response(JSON.stringify(out), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return { fetch: fn, sent };
}

/** A live client on the fake fetch, collecting every LlmCall it emits. */
export function liveLlm(handler: Handler, config: Partial<LlmConfig> = {}) {
  const calls: LlmCall[] = [];
  const f = fakeFetch(handler);
  const llm = createLlm({ config: { ...TEST_CONFIG, ...config }, fetch: f.fetch, onCall: (c) => calls.push(c) });
  return { llm, calls, sent: f.sent };
}

export function mockLlm() {
  const calls: LlmCall[] = [];
  const llm = createLlm({ config: { ...TEST_CONFIG, mode: 'mock' }, fetch: () => { throw new Error('network in a mock test'); }, onCall: (c) => calls.push(c) });
  return { llm, calls };
}
