import type { LlmCall } from '@biz/contracts';
import { loadEnv } from '@biz/data';
import { createBudget, type Budget } from './budget.ts';

export { createBudget, type Budget } from './budget.ts';

// OpenRouter chat completions over fetch, no SDK. OpenRouter itself moves to the next entry of
// `models` when one fails. Spend is summed from `usage.cost` in a Budget the runs share; at the cap no request goes out.
// No key or LLM_MODE=mock: mode is "mock" and jobs use their code-written sentence, no network.

export type ToolCall = { id: string; type: 'function'; function: { name: string; arguments: string } };
export type Message = { role: 'system' | 'user' | 'assistant' | 'tool'; content: string | null; tool_calls?: ToolCall[]; tool_call_id?: string };
export type ToolDef = { name: string; description: string; parameters: Record<string, unknown> };

export type LlmConfig = {
  apiKey: string;
  baseUrl: string;
  models: string[]; // [LLM_MODEL, ...LLM_FALLBACK_MODELS]
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
  budgetUsd: number;
  mode: 'live' | 'mock';
};

/** Read LLM_* and OPENROUTER_* from the environment (root .env loaded once). The key is never logged. */
export function llmConfig(env?: NodeJS.ProcessEnv): LlmConfig {
  if (!env) loadEnv();
  const e = env ?? process.env;
  const num = (v: string | undefined, d: number) => (v && Number.isFinite(Number(v)) ? Number(v) : d);
  const list = (v: string | undefined) => (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return {
    apiKey: e.OPENROUTER_API_KEY?.trim() ?? '',
    baseUrl: (e.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1').replace(/\/+$/, ''),
    models: [...list(e.LLM_MODEL), ...list(e.LLM_FALLBACK_MODELS)],
    temperature: num(e.LLM_TEMPERATURE, 0.2),
    maxTokens: num(e.LLM_MAX_TOKENS, 800),
    timeoutMs: num(e.LLM_TIMEOUT_MS, 20000),
    budgetUsd: num(e.LLM_BUDGET_USD, 2),
    mode: e.LLM_MODE === 'mock' ? 'mock' : 'live',
  };
}

export type ChatRequest = {
  messages: Message[];
  schema?: { name: string; schema: Record<string, unknown> }; // response_format json_schema
  tools?: ToolDef[];
  model?: string; // put first, before the configured models
  temperature?: number;
};
export type Usage = { tokensIn: number; tokensOut: number; costUsd: number; ms: number };
export type ChatReply = Usage & ({ ok: true; message: Message; model: string; fallbackUsed: boolean; finishReason: string } | { ok: false; error: string });

export interface Llm {
  readonly mode: 'live' | 'mock';
  readonly models: string[];
  chat(req: ChatRequest): Promise<ChatReply>;
  spentUsd(): number;
  /** The cap and the spend, shared by every client made with the same Budget. */
  readonly budget: Budget;
  /** Hands one LlmCall per job run to the onCall hook (P05 stores it). */
  emit(call: LlmCall): void;
}

export type LlmOptions = {
  config?: LlmConfig;
  fetch?: typeof fetch;
  onCall?: (call: LlmCall) => void;
  spentUsd?: number; // spend already recorded, so a restart keeps counting toward the cap
  budget?: Budget; // shared by every run of the process (default: one for this client)
};

const base = (model: string) => model.split(':')[0]!;
type Json = Record<string, any>;

export function createLlm(opts: LlmOptions = {}): Llm {
  const config = opts.config ?? llmConfig();
  const doFetch = opts.fetch ?? fetch;
  const mode = config.mode === 'mock' || !config.apiKey ? 'mock' : 'live';
  const budget = opts.budget ?? createBudget(config.budgetUsd, opts.spentUsd ?? 0);

  async function chat(req: ChatRequest): Promise<ChatReply> {
    const t0 = Date.now();
    const zero = { tokensIn: 0, tokensOut: 0, costUsd: 0 };
    const fail = (error: string, usage = zero): ChatReply => ({ ok: false, error, ...usage, ms: Date.now() - t0 });
    if (mode === 'mock') return fail('MOCK_MODE');
    const models = req.model ? [req.model, ...config.models.filter((m) => m !== req.model)] : config.models;
    if (!models.length) return fail('NO_MODEL: set LLM_MODEL');
    const settle = budget.reserve();
    if (!settle) return fail(`BUDGET_EXCEEDED: spent ${budget.spentUsd().toFixed(4)} of ${budget.capUsd} USD`);
    let cost = 0;
    const body = {
      model: models[0],
      models,
      messages: req.messages,
      temperature: req.temperature ?? config.temperature,
      max_tokens: config.maxTokens,
      ...(req.schema ? { response_format: { type: 'json_schema', json_schema: { name: req.schema.name, strict: true, schema: req.schema.schema } } } : {}),
      ...(req.tools?.length ? { tools: req.tools.map((t) => ({ type: 'function', function: t })), tool_choice: 'auto' } : {}),
    };
    try {
      const res = await doFetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        // Only X-Title identifies the app; no user data goes in headers or body.
        headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json', 'X-Title': 'Biziness' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(config.timeoutMs),
      });
      const json = (await res.json().catch(() => ({}))) as Json;
      if (!res.ok) return fail(`HTTP ${res.status}: ${String(json.error?.message ?? res.statusText).slice(0, 200)}`);
      const usage = {
        tokensIn: Number(json.usage?.prompt_tokens) || 0,
        tokensOut: Number(json.usage?.completion_tokens) || 0,
        costUsd: Number(json.usage?.cost) || 0,
      };
      cost = usage.costUsd;
      const choice = json.choices?.[0];
      if (!choice?.message || choice.error || choice.finish_reason === 'error')
        return fail(`PROVIDER: ${String(choice?.error?.message ?? 'no choice returned').slice(0, 200)}`, usage);
      const model = String(json.model ?? models[0]);
      const fallbackUsed = !base(model).startsWith(base(models[0]!));
      return { ok: true, message: choice.message, model, fallbackUsed, finishReason: String(choice.finish_reason ?? ''), ...usage, ms: Date.now() - t0 };
    } catch (e) {
      const name = e instanceof Error ? e.name : '';
      if (name === 'TimeoutError' || name === 'AbortError') return fail(`TIMEOUT after ${config.timeoutMs} ms`);
      return fail(`NETWORK: ${e instanceof Error ? e.message.slice(0, 200) : String(e)}`);
    } finally {
      settle(cost);
    }
  }

  return { mode, models: config.models, chat, spentUsd: () => budget.spentUsd(), budget, emit: (call) => opts.onCall?.(call) };
}
