import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lang } from '@biz/contracts';

// [ASM §8-D8] Prompts live in packages/agent/prompts/*.md and are read on every call:
// editing the file changes the behaviour, no code change needed. prompts/<id>.md is English (the default);
// prompts/vi/<id>.md is the Vietnamese one, used with APP_LANG=vi.

export type PromptId = 'explain-health' | 'draft-dossier' | 'ask' | 'classify-flag';
export type Prompt = {
  id: PromptId;
  version: string;
  model?: string; // "default": the LLM_MODEL chain from .env
  temperature: number;
  system: string; // body after the front matter, HTML comments (trace links) removed
};

const DIR = new URL('../../prompts/', import.meta.url);

export function loadPrompt(id: PromptId): Prompt {
  const path = `${lang() === 'vi' ? 'vi/' : ''}${id}.md`;
  const name = `prompts/${path}`;
  const raw = readFileSync(fileURLToPath(new URL(path, DIR)), 'utf8').replace(/\r\n/g, '\n');
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
  if (!m) throw new Error(`${name}: front matter missing`);
  const meta = Object.fromEntries(
    m[1]!.split('\n').filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]),
  );
  const temperature = Number(meta.temperature);
  if (meta.id !== id) throw new Error(`${name}: id is "${meta.id}"`);
  if (!/^\d+\.\d+\.\d+$/.test(meta.version ?? '')) throw new Error(`${name}: version must be x.y.z`);
  if (!(temperature >= 0 && temperature <= 2)) throw new Error(`${name}: temperature must be 0–2`);
  if (!meta.model) throw new Error(`${name}: model missing`);
  return {
    id,
    version: meta.version!,
    model: meta.model === 'default' ? undefined : meta.model,
    temperature,
    system: m[2]!.replace(/<!--[\s\S]*?-->/g, '').trim(),
  };
}
