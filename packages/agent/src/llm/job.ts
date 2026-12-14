import type { GuardVerdict, LlmCall, LlmJob } from '@biz/contracts';
import type { Llm, Message, ToolDef } from './client/index.ts';
import type { Fact } from './facts.ts';
import { guardText, mask, type MaskDict } from './guard/index.ts';
import { loadPrompt, type PromptId } from './prompt.ts';

// One job run: prompt file -> masked input -> LLM (tools, JSON schema) -> zod -> guard.
// Any failure (mock mode, error, timeout, budget, bad JSON, guard) returns the code-written template.
// Exactly one LlmCall is emitted per run, whatever the number of HTTP requests (tool rounds).

export type JobContext = { llm: Llm; caseId: string; dict?: MaskDict };
export type JobResult<T> = { output: T; call: LlmCall };
export type Tool = ToolDef & { run(args: Record<string, unknown>): unknown };

/** A zod schema, typed structurally (zod is a dependency of @biz/contracts, not of this package). */
export type Schema<T> = {
  safeParse(v: unknown): { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } };
  toJSONSchema(): Record<string, unknown>;
};

type Failure = GuardVerdict['failures'][number];

export type JobSpec<T> = {
  job: LlmJob;
  prompt: PromptId;
  input: unknown; // JSON for the user message; masked before it is sent
  schema: Schema<T>;
  facts: Fact[]; // the only figures the output may quote
  customer: boolean; // customer-facing: banned words and internal codes checked
  text(out: T): string; // the prose the guard reads
  template(): T; // code-written fallback, built from the same facts
  tools?: Tool[];
  check?(out: T): Failure[]; // job-specific rules
  finish?(out: T): T; // code-side touches after the guard (disclaimer)
};

const MAX_ROUNDS = 4;

export async function runJob<T>(ctx: JobContext, spec: JobSpec<T>): Promise<JobResult<T>> {
  const prompt = loadPrompt(spec.prompt);
  const dict = ctx.dict ?? {};
  const verdict = (out: T) => guardText(spec.text(out), { allowed: spec.facts, dict, customer: spec.customer }, spec.check?.(out));
  const base: LlmCall = {
    job: spec.job, caseId: ctx.caseId, model: 'mock', fallbackUsed: false, mode: ctx.llm.mode,
    promptVersion: `${prompt.id}@${prompt.version}`, tokensIn: 0, tokensOut: 0, costUsd: 0, ms: 0,
    guard: { pass: true, failures: [] }, usedTemplate: true, at: new Date().toISOString(),
  };
  const done = (out: T, call: LlmCall): JobResult<T> => {
    ctx.llm.emit(call);
    return { output: spec.finish ? spec.finish(out) : out, call };
  };

  if (ctx.llm.mode === 'mock') {
    const out = spec.template();
    return done(out, { ...base, guard: verdict(out) });
  }

  const t0 = Date.now();
  const messages: Message[] = [
    { role: 'system', content: prompt.system },
    { role: 'user', content: mask(JSON.stringify(spec.input), dict) },
  ];
  const schema = { name: spec.job, schema: withoutMeta(spec.schema.toJSONSchema()) };
  const tools = spec.tools ?? [];
  const defs = tools.map(({ name, description, parameters }) => ({ name, description, parameters }));
  const live = { ...base, model: prompt.model ?? ctx.llm.models[0] ?? 'unknown' };
  const fallback = (failures: Failure[], error?: string) =>
    done(spec.template(), { ...live, ms: Date.now() - t0, guard: { pass: false, failures }, usedTemplate: true, ...(error ? { error } : {}) });

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const r = await ctx.llm.chat({ messages, schema, tools: defs, model: prompt.model, temperature: prompt.temperature });
    live.tokensIn += r.tokensIn;
    live.tokensOut += r.tokensOut;
    live.costUsd += r.costUsd;
    if (!r.ok) return fallback([{ check: 'schema', detail: `no LLM output: ${r.error}` }], r.error);
    live.model = r.model;
    live.fallbackUsed ||= r.fallbackUsed;
    const calls = r.message.tool_calls ?? [];
    if (!calls.length) {
      const parsed = parseJson(r.message.content, spec.schema);
      const cut = r.finishReason === 'length' ? ' (cut at LLM_MAX_TOKENS)' : '';
      if (typeof parsed === 'string') return fallback([{ check: 'schema', detail: parsed + cut }]);
      const g = verdict(parsed.data);
      if (!g.pass) return fallback(g.failures);
      return done(parsed.data, { ...live, ms: Date.now() - t0, guard: g, usedTemplate: false });
    }
    // [ASM §2-Q3] read-only tools: they return computed results, masked like the input.
    messages.push({ role: 'assistant', content: r.message.content ?? null, tool_calls: calls });
    for (const c of calls) {
      const tool = tools.find((t) => t.name === c.function.name);
      const result = tool ? tool.run(parseArgs(c.function.arguments)) : { error: 'UNKNOWN_TOOL' };
      messages.push({ role: 'tool', tool_call_id: c.id, content: mask(JSON.stringify(result), dict) });
    }
  }
  return fallback([{ check: 'schema', detail: `no answer after ${MAX_ROUNDS} tool rounds` }], 'TOO_MANY_TOOL_ROUNDS');
}

function withoutMeta(schema: Record<string, unknown>): Record<string, unknown> {
  const { $schema: _, ...rest } = schema;
  return rest;
}

function parseArgs(s: string): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(s || '{}');
    return v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** JSON from the reply (fences and prose around it tolerated), checked with the job schema. */
function parseJson<T>(content: string | null, schema: Schema<T>): { data: T } | string {
  const text = content ?? '';
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end < start) return 'reply is not JSON';
  let value: unknown;
  try {
    value = JSON.parse(text.slice(start, end + 1));
  } catch {
    return 'reply is not valid JSON';
  }
  const r = schema.safeParse(value);
  return r.success ? { data: r.data } : `schema: ${r.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`;
}
