// Inline Markdown (marked tokens) flattened into styled runs, shared by the Word and PowerPoint writers.
import { Lexer, type Token, type Tokens } from 'marked';
import { MARK_OFF, MARK_ON } from './text.ts';

export type Run = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  code?: boolean;
  mark?: boolean;
  href?: string;
  br?: boolean;
  image?: { src: string; alt: string };
};
type Style = Omit<Run, 'text' | 'br' | 'image'>;
export type T = Tokens.Generic;

/** Block tokens of a Markdown text (GFM tables, task lists). */
export const lex = (md: string): T[] => Lexer.lex(md, { gfm: true }) as T[];

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: '\u00a0' };
export const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e: string) => ENT[e]!);

function flatten(tokens: Token[] = [], style: Style = {}): Run[] {
  const out: Run[] = [];
  for (const t of tokens as T[]) {
    const kids = (extra: Style) => out.push(...flatten(t.tokens, { ...style, ...extra }));
    switch (t.type) {
      case 'strong':
        kids({ bold: true });
        break;
      case 'em':
        kids({ italic: true });
        break;
      case 'del':
        kids({ strike: true });
        break;
      case 'link':
        kids({ href: t.href });
        break;
      case 'codespan':
        out.push({ ...style, code: true, text: decode(t.text) });
        break;
      case 'image':
        out.push({ ...style, text: '', image: { src: t.href, alt: t.text } });
        break;
      case 'br':
        out.push({ text: '', br: true });
        break;
      case 'checkbox':
        out.push({ ...style, text: t.checked ? '☑ ' : '☐ ' });
        break;
      case 'html': {
        if (/^<br\s*\/?>$/i.test(t.raw.trim())) out.push({ text: '', br: true });
        else if (t.raw.replace(/<[^>]*>/g, '')) out.push({ ...style, text: decode(t.raw.replace(/<[^>]*>/g, '')) });
        break;
      }
      default:
        if (t.tokens?.length) kids({});
        else if (typeof t.text === 'string') out.push({ ...style, text: decode(t.text) });
    }
  }
  return out;
}

/** Runs of inline tokens; text between the highlight marks gets `mark`. */
export function runs(tokens: Token[] | undefined): Run[] {
  let on = false;
  const out: Run[] = [];
  for (const r of flatten(tokens)) {
    if (!r.text.includes(MARK_ON) && !r.text.includes(MARK_OFF)) {
      out.push(on ? { ...r, mark: true } : r);
      continue;
    }
    for (const part of r.text.split(/(\uE000|\uE001)/)) {
      if (part === MARK_ON) on = true;
      else if (part === MARK_OFF) on = false;
      else if (part) out.push({ ...r, text: part, ...(on ? { mark: true } : {}) });
    }
  }
  return out;
}

/** Plain text of inline tokens (speaker notes, alt text). */
export const plainText = (tokens: Token[] | undefined) => runs(tokens).map((r) => (r.br ? '\n' : r.text)).join('');

/** A paragraph made only of images (and spaces): its images. */
export function onlyImages(t: T): { src: string; alt: string }[] | null {
  const parts = runs(t.tokens).filter((r) => r.br || r.image || r.text.trim());
  return parts.length && parts.every((r) => r.image) ? parts.map((r) => r.image!) : null;
}

/** Mermaid sources of a token tree, in document order. */
export function mermaidBlocks(tokens: T[]): string[] {
  const out: string[] = [];
  const walk = (list: T[] | undefined) =>
    list?.forEach((t) => {
      if (t.type === 'code' && t.lang?.trim() === 'mermaid') out.push(t.text);
      walk(t.tokens);
      if (t.type === 'list') walk(t.items);
    });
  walk(tokens);
  return out;
}

/** A list item's blocks; a task checkbox becomes ☑ / ☐ at the start of its first paragraph. */
export function itemTokens(item: T): T[] {
  const list = (item.tokens as T[]).filter((t) => t.type !== 'checkbox');
  const i = list.findIndex((t) => t.type === 'text' || t.type === 'paragraph');
  if (item.task && i >= 0) list[i] = { ...list[i]!, tokens: [{ type: 'text', raw: '', text: item.checked ? '☑ ' : '☐ ' }, ...(list[i]!.tokens ?? [])] };
  return list;
}

/** Relative column widths of a table: average text length per column, kept within 5–60. */
export function colWeights(t: T): number[] {
  const rows: T[][] = [t.header, ...t.rows];
  return t.header.map((_: T, i: number) => Math.min(60, Math.max(5, rows.reduce((a, r) => a + (r[i]?.text.length ?? 0), 0) / rows.length + 3)));
}
