// Which Markdown files are sources, their product code, and the names of what they export to [ASM §8].
import { readdirSync } from 'node:fs';

export type Kind = 'vars' | 'slides' | 'doc' | 'readme' | 'business-case';
export type Source = { name: string; code: string; stem: string; kind: Kind };

export const SUBMISSION = '00. SUBMISSION.md';
export const BUSINESS_CASE = 'BUSINESS_CASE.md';

/** Standard export names per product; any other .md gets a slug of its file name. */
const STEMS: Record<string, string> = {
  D01: 'D01-Project-Overview',
  D02: 'D02-BRD',
  D03: 'D03-Business-Flow',
  D04: 'D04-Use-Cases',
  D05: 'D05-Wireframes',
  D06: 'D06-Sequence',
  D07: 'D07-API-Spec',
  D08: 'D08-Prompt-Engineering',
  D09: 'D09-Source-Code',
  D10: 'D10-README-Testing',
  D11: 'D11-Video-Script',
  BUSINESS_CASE: 'Business-Case',
};

/** "D12. EXTRA_NOTES.md" → "D12-Extra-Notes"; diacritics dropped. */
export function slug(name: string): string {
  const words = name
    .replace(/\.[A-Za-z0-9]{1,5}$/, '') // an extension, not "D12. NOTES"
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
  return words.map((w) => (/^D\d+$/i.test(w) || /^[A-Z0-9]{2,3}$/.test(w) ? w.toUpperCase() : w[0]!.toUpperCase() + w.slice(1).toLowerCase())).join('-') || 'Untitled';
}

/** D01…D99 from a leading "D1", "d02 …"; BUSINESS_CASE from "business case…"; null otherwise. */
export function codeOf(name: string): string | null {
  const d = /^d0?(\d{1,2})(?!\d)/i.exec(name);
  if (d) return `D${d[1]!.padStart(2, '0')}`;
  if (/^business[\s_-]?case/i.test(name)) return 'BUSINESS_CASE';
  return null;
}

export function sourceOf(name: string): Source {
  const code = name === SUBMISSION ? '00' : (codeOf(name) ?? slug(name));
  const stem = STEMS[code] ?? slug(name);
  const kind: Kind =
    name === SUBMISSION ? 'vars' : code === 'D01' ? 'slides' : code === 'D10' ? 'readme' : code === 'BUSINESS_CASE' ? 'business-case' : 'doc';
  return { name, code, stem, kind };
}

/** Every docs/output/*.md except README.md, in name order. */
export function listSources(dir: string): Source[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.md') && e.name.toLowerCase() !== 'readme.md')
    .map((e) => sourceOf(e.name))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** `pnpm output D2 bc` → sources whose code or stem matches (D2 = D02, bc = BUSINESS_CASE). */
export function filterSources(sources: Source[], wanted: string[]): Source[] {
  if (!wanted.length) return sources;
  const norm = (s: string) => (/^bc$/i.test(s) ? 'BUSINESS_CASE' : (codeOf(s) ?? s).toUpperCase());
  const want = new Set(wanted.map(norm));
  return sources.filter((s) => want.has(s.code.toUpperCase()) || want.has(s.stem.toUpperCase()));
}

/** A file of final/ that replaces an export: "D01 Project Overview.pptx" → D01-Project-Overview.pptx. */
export function finalTarget(file: string): { code: string; out: string } | null {
  const ext = /\.([A-Za-z0-9]+)$/.exec(file)?.[1]?.toLowerCase();
  const code = codeOf(file);
  if (!ext || !code || file.startsWith('.')) return null;
  return { code, out: `${STEMS[code] ?? slug(file.replace(/\.[^.]+$/, ''))}.${ext}` };
}
