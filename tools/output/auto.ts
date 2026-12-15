// Auto blocks: `<!-- auto:NAME -->` regenerated from the code on sync, so D07 and D08 always match it [ASM §8-D7, §8-D8].
// Only committed files are read: .env.example, never .env or .env.local (secrets).
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { DEFAULTS } from '../../packages/agent/params.ts';
import { llmConfig } from '../../packages/agent/src/llm/client/index.ts';
import { loadPrompt, type PromptId } from '../../packages/agent/src/llm/prompt.ts';
import { apiTable } from './auto-api.ts';
import { tables } from './blocks.ts';
import { type BusinessCase, fmt, resultsTable } from './business-case.ts';

export type AutoCtx = { root: string; dir: string; bc: BusinessCase | null };
export const AUTO_NAMES = ['api', 'llm', 'prompts', 'params', 'business-case'] as const;

/** The block's new content, or null for an unknown name. `inner` is the current content (params keeps its rationale). */
export function generate(name: string, inner: string, ctx: AutoCtx): string | null {
  switch (name) {
    case 'api':
      return apiTable(JSON.parse(readFileSync(join(ctx.root, 'apps', 'api', 'openapi.json'), 'utf8')));
    case 'llm':
      return llmTable(readFileSync(join(ctx.root, '.env.example'), 'utf8'));
    case 'prompts':
      return promptsText(join(ctx.root, 'packages', 'agent', 'prompts'));
    case 'params':
      return paramsTable(readFileSync(join(ctx.root, 'packages', 'agent', 'params.ts'), 'utf8'), DEFAULTS, rationale(inner), traceLinker(ctx));
    case 'business-case':
      return ctx.bc ? resultsTable(ctx.bc) : '[ĐIỀN: chưa có BUSINESS_CASE.md]';
    default:
      return null;
  }
}

/** KEY=VALUE lines of an env file (comments and blanks skipped). */
export function parseEnv(text: string): Record<string, string> {
  return Object.fromEntries(
    text
      .split(/\r?\n/)
      .map((l) => /^\s*([A-Z0-9_]+)\s*=(.*)$/.exec(l))
      .filter((m) => m !== null)
      .map((m) => [m[1]!, m[2]!.trim()]),
  );
}

/** Model and parameters as the code resolves them from .env.example (defaults of llmConfig included). No key. */
export function llmTable(envExample: string): string {
  const c = llmConfig(parseEnv(envExample) as NodeJS.ProcessEnv);
  const [main, ...fallback] = c.models;
  const code = (s: string | undefined) => (s ? `\`${s}\`` : '(chưa đặt)');
  return [
    '| Tham số | Giá trị | Biến môi trường |',
    '| --- | --- | --- |',
    `| Model chính | ${code(main)} | \`LLM_MODEL\` |`,
    `| Model dự phòng, theo thứ tự | ${fallback.map(code).join(', ') || '(không có)'} | \`LLM_FALLBACK_MODELS\` |`,
    `| Temperature mặc định | ${exact.format(c.temperature)} | \`LLM_TEMPERATURE\` (mỗi prompt đặt riêng trong front matter) |`,
    `| Số token trả lời tối đa | ${fmt(c.maxTokens)} | \`LLM_MAX_TOKENS\` |`,
    `| Thời gian chờ mỗi lần gọi | ${fmt(c.timeoutMs)} ms | \`LLM_TIMEOUT_MS\` |`,
    `| Ngân sách cho mọi lượt chạy | ${fmt(c.budgetUsd)} USD | \`LLM_BUDGET_USD\` |`,
    `| Chế độ | ${c.mode} (không có key thì mock: câu mẫu do code viết) | \`LLM_MODE\` |`,
    `| Cổng gọi model | ${code(c.baseUrl)} (OpenRouter tự chuyển sang model kế tiếp khi một model lỗi) | \`OPENROUTER_BASE_URL\` |`,
    '',
    '_Giá trị theo `.env.example` và mặc định trong `packages/agent/src/llm/client/index.ts`._',
  ].join('\n');
}

/** Each prompt: front matter, and the exact system text sent to the model (loadPrompt: HTML comments removed). */
export function promptsText(dir: string): string {
  const ids = readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.slice(0, -3))
    .sort();
  const out = ['| Prompt | Phiên bản | Model | Temperature |', '| --- | --- | --- | --- |'];
  const bodies: string[] = [];
  for (const id of ids) {
    const p = loadPrompt(id as PromptId);
    const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(join(dir, `${id}.md`), 'utf8'))?.[1] ?? '';
    const fields = front.split(/\r?\n/).filter((l) => l.includes(':')).map((l) => `\`${l.trim()}\``);
    out.push(`| \`${id}\` | ${p.version} | ${p.model ?? 'mặc định (chuỗi `LLM_MODEL`)'} | ${exact.format(p.temperature)} |`);
    const fence = '`'.repeat(Math.max(3, ...[...p.system.matchAll(/`+/g)].map((m) => m[0].length + 1)));
    bodies.push(
      `### Prompt \`${id}\``,
      '',
      `File \`packages/agent/prompts/${id}.md\`. Front matter: ${fields.join(' · ')}.`,
      '',
      'Văn bản gửi model (system prompt):',
      '',
      `${fence}text`,
      p.system,
      fence,
      '',
    );
  }
  return [...out, '', ...bodies].join('\n');
}

/** Team-written "Lý do / nguồn" of an existing params table, by parameter key. */
export function rationale(inner: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const t of tables(inner)) {
    const col = t.header.findIndex((h) => /lý do/i.test(h));
    if (col < 0) continue;
    for (const r of t.rows) {
      const key = /^`([\w.]+)`$/.exec(r.cells[0] ?? '')?.[1];
      if (key && r.cells[col]) out.set(key, r.cells[col]!);
    }
  }
  return out;
}

const pipe = (s: string) => s.replace(/\|/g, '\\|');
const exact = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 6 });

/** Value as the team reads it: 30.000.000, 0,7, "cover 0,34 · cost 0,36". */
export function showValue(v: unknown): string {
  if (typeof v === 'number') return exact.format(v);
  if (typeof v === 'string') return v === '' ? '(trống)' : `\`${v}\``;
  if (Array.isArray(v)) return v.map(showValue).join(' · ');
  if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k} ${showValue(x)}`).join(' · ');
  return String(v);
}

/** `| Tham số | Giá trị | Ý nghĩa | Lý do / nguồn |`: meaning from the comment above each key in params.ts. */
export function paramsTable(src: string, values: object, why: Map<string, string>, link: (s: string) => string = (s) => s): string {
  const meaning = new Map<string, string>();
  let comment: string[] = [];
  const body = src.slice(Math.max(0, src.indexOf('export const DEFAULTS')));
  for (const l of body.split(/\r?\n/)) {
    const c = /^\s*\/\/\s?(.*)$/.exec(l);
    const k = /^\s*(\w+)\s*:/.exec(l);
    if (c) comment.push(c[1]!.trim());
    else if (k && comment.length) {
      meaning.set(k[1]!, comment.join(' '));
      comment = [];
    } else if (!k) comment = [];
  }
  const rows = Object.entries(values).map(
    ([k, v]) => `| \`${k}\` | ${pipe(showValue(v))} | ${pipe(link(meaning.get(k) ?? ''))} | ${why.get(k) ?? '[ĐIỀN: lý do, nguồn]'} |`,
  );
  return ['| Tham số | Giá trị | Ý nghĩa | Lý do / nguồn |', '| --- | --- | --- | --- |', ...rows].join('\n');
}

/** `[ASM §6.2-Forecast]` in a code comment → a working link to the line of the assignment (AGENT.md). */
function traceLinker(ctx: AutoCtx): (s: string) => string {
  const file = join(ctx.root, 'docs', '0. ASSIGNMENT.md');
  const lines = new Map<string, number>();
  readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .forEach((l, i) => [...l.matchAll(/<a\s+(?:id|name)="([^"]+)"/g)].forEach((m) => lines.set(m[1]!, i + 1)));
  const rel = relative(ctx.dir, file).replaceAll('\\', '/').replaceAll(' ', '%20');
  const anchor = (code: string) => `asm-${code.replace('§', '').split('…')[0]!.trim().toLowerCase().replaceAll('.', '-')}`;
  return (s) =>
    s.replace(/\[ASM\s+(§[^\]]+)\]/g, (_, list: string) =>
      list
        .split(/,\s*/)
        .map((code, i) => {
          const line = lines.get(anchor(code));
          const label = `${i ? '' : 'ASM '}${code.trim()}`;
          return line ? `[${label}](${rel}:${line})` : label;
        })
        .join(', '),
    );
}
