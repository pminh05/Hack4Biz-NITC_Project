// `pnpm output:check`: blanks, unknown {{vars}}, broken images and includes, stale auto blocks, more than 10 slides,
// final/ files older than their draft. Reads only [ASM §8, §9].
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { generate } from './auto.ts';
import { autoBlocks, sameBlock, splitSlides } from './blocks.ts';
import { imagePath, isExternal } from './images.ts';
import type { Issue, Project } from './project.ts';
import { isPrinted } from './final.ts';
import { finalTarget, type Source } from './sources.ts';
import { BLANK, fenceMask, hintMask, includeOf, VAR } from './text.ts';

export const MAX_SLIDES = 10; // [ASM §8-D1]
const IMAGE = /!\[[^\]]*\]\((<[^>]*>|[^)\s]+)(?:\s+"[^"]*")?\)|<img[^>]*\ssrc="([^"]+)"/g;

/** final/ files that replace an export (dot files never do). The submission PDFs are among them: final.ts prints them. */
export function finalFiles(dir: string): { file: string; code: string; out: string }[] {
  const d = join(dir, 'final');
  if (!existsSync(d)) return [];
  return readdirSync(d, { withFileTypes: true })
    .filter((e) => e.isFile() && !/\.md$/i.test(e.name))
    .flatMap((e) => {
      const t = finalTarget(e.name);
      return t ? [{ file: join(d, e.name), ...t }] : [];
    });
}

export function check(p: Project, sources: Source[]): Issue[] {
  const issues: Issue[] = [...p.issues];
  const add = (level: Issue['level'], file: string, line: number | undefined, msg: string) => issues.push({ level, file, line, msg });
  for (const s of sources) {
    const text = p.read(s.name) ?? '';
    const lines = text.split('\n');
    const code = fenceMask(lines);
    const hint = hintMask(lines);
    // Comments (auto and include markers, notes) blanked out, line numbers kept.
    const seen = text.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' ')).split('\n');

    const auto = autoBlocks(text);
    for (const e of auto.errors) add('error', s.name, e.line + 1, e.msg);
    for (const b of auto.blocks) {
      const body = generate(b.name, b.inner, p.ctx);
      if (body === null) add('error', s.name, b.open + 1, `phần tự sinh "auto:${b.name}" không có (có: api, llm, prompts, params, business-case)`);
      else if (!sameBlock(b.inner, body)) add('error', s.name, b.open + 1, `phần tự sinh "auto:${b.name}" đã cũ: chạy pnpm output để đồng bộ`);
    }
    lines.forEach((l, i) => {
      const inc = code[i] ? null : includeOf(l);
      if (inc && p.read(inc) === null) add('error', s.name, i + 1, `không có file để ghép: ${inc}`);
    });
    seen.forEach((l, i) => {
      if (hint[i]) return;
      const blanks = [...l.matchAll(BLANK)].map((m) => m[0]);
      if (blanks.length) add('strict', s.name, i + 1, blanks.join(' '));
      if (code[i]) return;
      for (const m of l.matchAll(VAR)) if (!Object.hasOwn(p.vars, m[1]!)) add('error', s.name, i + 1, `biến không có: {{${m[1]}}}`);
      for (const m of l.matchAll(IMAGE)) {
        const src = (m[1] ?? m[2])!;
        if (!isExternal(src) && !existsSync(imagePath(src, p.dir))) add('error', s.name, i + 1, `ảnh không có: ${src}`);
      }
    });
    if (s.kind === 'slides') {
      const n = splitSlides(p.prepare(s)).length;
      if (n > MAX_SLIDES) add('strict', s.name, undefined, `${n} slide, đề cho tối đa ${MAX_SLIDES}`);
    }
  }
  const codes = new Set(sources.map((s) => s.code));
  for (const f of finalFiles(p.dir).filter((f) => !isPrinted(f.file))) {
    const src = p.sources.find((s) => s.code === f.code);
    if (src && codes.has(f.code) && statSync(join(p.dir, src.name)).mtimeMs > statSync(f.file).mtimeMs)
      add('warn', `final/${f.file.split(/[\\/]/).pop()}`, undefined, `${src.name} được sửa sau file này: hai bản có thể đã lệch nhau`);
  }
  return issues;
}

const LABEL = { error: 'LỖI', warn: 'CẢNH BÁO', strict: 'CÒN ĐIỀN' } as const;

/** Prints the issues; returns how many are errors (`strict` ones count with --final). */
export function report(issues: Issue[], final: boolean): number {
  const order = { error: 0, strict: 1, warn: 2 };
  const sorted = [...issues].sort((a, b) => order[a.level] - order[b.level] || (a.file ?? '').localeCompare(b.file ?? '') || (a.line ?? 0) - (b.line ?? 0));
  for (const i of sorted) {
    const where = i.file ? `${i.file}${i.line ? `:${i.line}` : ''}` : '';
    const label = i.level === 'strict' && final ? 'LỖI' : LABEL[i.level];
    console.log(`${label.padEnd(9)} ${where}  ${i.msg}`);
  }
  const count = (l: Issue['level']) => issues.filter((i) => i.level === l).length;
  const strict = count('strict');
  const errors = count('error') + (final ? strict : 0);
  const open = issues.filter((i) => i.level === 'strict');
  const kinds = [
    [open.filter((i) => i.msg.includes('[ĐIỀN')).length, 'dòng còn ô [ĐIỀN]'],
    [open.filter((i) => i.msg.includes(' slide,')).length, `file quá ${MAX_SLIDES} slide`],
    [open.filter((i) => i.msg.startsWith('`commit`')).length, '`commit` chưa chốt'],
  ] as const;
  const what = kinds.filter(([n]) => n).map(([n, l]) => `${n} ${l}`).join(', ');
  const tail = strict ? ` Chưa xong: ${what}${final ? ' (--final tính là lỗi)' : ''}.` : '';
  console.log(`\n${errors} lỗi, ${count('warn') + (final ? 0 : strict)} cảnh báo.${tail}`);
  return errors;
}
