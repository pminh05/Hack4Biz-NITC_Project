// One docs folder loaded: sources, variables, business case, and each source turned into export-ready Markdown [ASM §8].
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { type AutoCtx, generate } from './auto.ts';
import { fillAuto, keyValues } from './blocks.ts';
import { type BusinessCase, bcVars, parseBusinessCase } from './business-case.ts';
import { BUSINESS_CASE, listSources, type Source, SUBMISSION } from './sources.ts';
import {
  BLANK,
  dropTrace,
  expandIncludes,
  exportLinks,
  markBlanks,
  rebaseLinks,
  removeHints,
  stripComments,
  substituteVars,
} from './text.ts';

/** `strict`: a warning that is an error with --final (blanks, too many slides, commit not set). */
export type Issue = { level: 'error' | 'warn' | 'strict'; file?: string; line?: number; msg: string };

export type Project = {
  root: string;
  dir: string;
  sources: Source[];
  vars: Record<string, string>;
  bc: BusinessCase | null;
  showTrace: boolean;
  issues: Issue[];
  /** File text with LF line ends, or null when missing. */
  read: (name: string) => string | null;
  /** The file with its auto blocks regenerated. */
  synced: (name: string) => string;
  /** Export-ready Markdown: includes, no hints or comments, variables, links for judges, blanks marked. */
  prepare: (src: Source) => string;
  ctx: AutoCtx;
};

const today = () => new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const plain = (v: string) => v.replace(/^`(.*)`$/, '$1').trim();

export function loadProject(root: string, dir: string): Project {
  const issues: Issue[] = [];
  const cache = new Map<string, string | null>();
  const read = (name: string) => {
    if (!cache.has(name)) {
      const file = join(dir, name);
      cache.set(name, existsSync(file) ? readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null);
    }
    return cache.get(name)!;
  };

  const vars: Record<string, string> = { today: today() };
  const sub = read(SUBMISSION);
  if (sub === null) issues.push({ level: 'warn', file: SUBMISSION, msg: 'không có file: chỉ có biến dựng sẵn' });
  for (const [k, { value }] of keyValues(sub ?? '')) vars[k] = value;

  const commit = plain(vars.commit ?? '');
  if (!commit || new RegExp(BLANK.source).test(commit)) {
    let head = '';
    try {
      head = execSync('git rev-parse --short HEAD', { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      head = '[ĐIỀN: commit nộp]';
    }
    vars.commit = head;
    issues.push({ level: 'strict', file: SUBMISSION, msg: `\`commit\` chưa điền: {{commit}} tạm lấy HEAD ${head}` });
  }

  const bcText = read(BUSINESS_CASE);
  const bc = bcText === null ? null : parseBusinessCase(bcText);
  for (const w of bc?.warnings ?? []) issues.push({ level: 'warn', file: BUSINESS_CASE, line: w.line + 1, msg: w.msg });
  if (bc) Object.assign(vars, bcVars(bc));

  const showTrace = !/^(no|không|khong|false|0)$/i.test(plain(vars.show_trace ?? 'yes'));
  const ctx: AutoCtx = { root, dir, bc };
  const synced = (name: string) => fillAuto(read(name) ?? '', (b) => generate(b.name, b.inner, ctx));

  const prepare = (src: Source) => {
    let md = expandIncludes(read(src.name) ?? '', read);
    md = substituteVars(stripComments(removeHints(md)), vars).text;
    if (src.kind === 'readme') {
      // Pasted into the root README: links re-pointed from this folder to the repo root, still clickable on GitHub.
      md = rebaseLinks(showTrace ? md : dropTrace(md), (h) => relative(root, resolve(dir, decodeURI(h))).replaceAll('\\', '/').replaceAll(' ', '%20'));
      return md.replace(/\uE000|\uE001/g, '');
    }
    return markBlanks(exportLinks(md, showTrace));
  };

  return { root, dir, sources: listSources(dir), vars, bc, showTrace, issues, read, synced, prepare, ctx };
}

/** Writes the regenerated auto blocks back (CRLF kept when the file uses it). Returns the names changed. */
export function syncAll(p: Project): string[] {
  const changed: string[] = [];
  for (const s of p.sources) {
    const before = p.read(s.name) ?? '';
    const after = p.synced(s.name);
    if (after === before) continue;
    const file = join(p.dir, s.name);
    const crlf = readFileSync(file, 'utf8').includes('\r\n');
    writeFileSync(file, crlf ? after.replace(/\n/g, '\r\n') : after);
    changed.push(s.name);
  }
  return changed;
}
