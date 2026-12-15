// Structures read out of the Markdown sources: tables, key/value rows, auto blocks, slides [ASM §8].
import { fenceMask } from './text.ts';

/** Cells of a table row (`\|` kept as a pipe), or null when the line is not a row. */
export function cells(line: string): string[] | null {
  const t = line.trim();
  if (!t.startsWith('|')) return null;
  return t
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, '|'));
}
const isRule = (c: string[]) => c.length > 0 && c.every((x) => /^:?-{1,}:?$/.test(x));

export type Row = { cells: string[]; line: number }; // line: 0-based
export type Table = { header: string[]; rows: Row[]; line: number };

/** Every pipe table outside code. */
export function tables(md: string): Table[] {
  const lines = md.split('\n');
  const code = fenceMask(lines);
  const out: Table[] = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    const header = code[i] ? null : cells(lines[i]!);
    const rule = cells(lines[i + 1]!);
    if (!header || !rule || !isRule(rule)) continue;
    const t: Table = { header, rows: [], line: i };
    for (i += 2; i < lines.length && !code[i]; i++) {
      const c = cells(lines[i]!);
      if (!c) break;
      t.rows.push({ cells: c, line: i });
    }
    out.push(t);
  }
  return out;
}

const KEY = /^`([\w.-]+)`$/;

/** Rows whose first cell is a backticked key (`` `team` ``): key → second cell. Used by 00. SUBMISSION and BUSINESS_CASE. */
export function keyValues(md: string): Map<string, { value: string; line: number }> {
  const out = new Map<string, { value: string; line: number }>();
  for (const t of tables(md))
    for (const r of t.rows) {
      const k = KEY.exec(r.cells[0] ?? '')?.[1];
      if (k && !out.has(k)) out.set(k, { value: r.cells[1] ?? '', line: r.line });
    }
  return out;
}

const OPEN = /^\s*<!--\s*auto:([\w-]+)\s*-->\s*$/;
const CLOSE = /^\s*<!--\s*\/auto:([\w-]+)\s*-->\s*$/;

/** `<!-- auto:NAME -->` … `<!-- /auto:NAME -->`, markers on their own lines. Lines 0-based. */
export type Auto = { name: string; open: number; close: number; inner: string };

export function autoBlocks(md: string): { blocks: Auto[]; errors: { line: number; msg: string }[] } {
  const lines = md.split('\n');
  const code = fenceMask(lines);
  const blocks: Auto[] = [];
  const errors: { line: number; msg: string }[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (code[i]) continue;
    const stray = CLOSE.exec(lines[i]!);
    if (stray) errors.push({ line: i, msg: `<!-- /auto:${stray[1]} --> không có dòng mở` });
    const name = OPEN.exec(lines[i]!)?.[1];
    if (!name) continue;
    let j = i + 1;
    while (j < lines.length && !(CLOSE.exec(lines[j]!)?.[1] === name && !code[j])) j++;
    if (j === lines.length) {
      errors.push({ line: i, msg: `<!-- auto:${name} --> thiếu dòng đóng <!-- /auto:${name} -->` });
      continue;
    }
    blocks.push({ name, open: i, close: j, inner: lines.slice(i + 1, j).join('\n') });
    i = j;
  }
  return { blocks, errors };
}

/** The file with each auto block's inside replaced by `fill(block)` (null keeps it). */
export function fillAuto(md: string, fill: (b: Auto) => string | null): string {
  const lines = md.split('\n');
  const { blocks } = autoBlocks(md);
  for (const b of [...blocks].reverse()) {
    const body = fill(b);
    if (body !== null) lines.splice(b.open + 1, b.close - b.open - 1, '', body.trim(), '');
  }
  return lines.join('\n');
}

/** Same content as `fill` would write, whitespace at the ends aside. */
export const sameBlock = (inner: string, body: string) => inner.trim() === body.trim();

export type Slide = { title: string; body: string; notes: string; line: number };

/**
 * D01: slides split on lines that are exactly `---` outside code. Title = first heading; a `Note:` line starts
 * the speaker notes (the rest of the slide). Front matter at the top and empty slides are skipped.
 */
export function splitSlides(md: string): Slide[] {
  const lines = md.split('\n');
  const code = fenceMask(lines);
  let start = 0;
  if (lines[0]?.trim() === '---') {
    const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
    if (end > 0 && lines.slice(1, end).every((l) => /^\s*([\w-]+\s*:.*)?$/.test(l))) start = end + 1;
  }
  const chunks: { lines: string[]; line: number }[] = [{ lines: [], line: start }];
  for (let i = start; i < lines.length; i++) {
    if (!code[i] && /^---\s*$/.test(lines[i]!)) chunks.push({ lines: [], line: i + 1 });
    else chunks.at(-1)!.lines.push(lines[i]!);
  }
  const slides: Slide[] = [];
  for (const c of chunks) {
    const mask = fenceMask(c.lines);
    const h = c.lines.findIndex((l, i) => !mask[i] && /^#{1,6}\s+\S/.test(l));
    const n = c.lines.findIndex((l, i) => !mask[i] && /^Note:/.test(l.trim()));
    const end = n < 0 ? c.lines.length : n;
    const body = c.lines.filter((_, i) => i < end && i !== h).join('\n').trim();
    const notes = n < 0 ? '' : [c.lines[n]!.trim().slice(5), ...c.lines.slice(n + 1)].join('\n').trim();
    const title = h < 0 || h > end ? '' : c.lines[h]!.replace(/^#{1,6}\s+/, '').replace(/\s+#*\s*$/, '').trim();
    if (title || body) slides.push({ title, body, notes, line: c.line });
  }
  return slides;
}
