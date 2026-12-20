// `pnpm output:final`: the submission PDFs [ASM §8]. The English drafts listed in SUBMITTED print to
// final/<code> <Name>.pdf in the print style of the Biziness design system (section Print, "Tài liệu A4"), with the
// Biziness and Hack4Biz × VPBank logos on every page. final/ holds the PDFs and its README. The rules a submission
// keeps: final/README.md and docs/output/README.md, section "Bản nộp".
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { type A4Frame, Printer } from './browser.ts';
import type { RenderOpts } from './docx.ts';
import { esc, toHtml } from './html.ts';
import { type Diagram, imagePath, isExternal } from './images.ts';
import type { Issue, Project } from './project.ts';
import { lex, mermaidBlocks } from './runs.ts';
import { codeOf, listSources } from './sources.ts';
import {
  BLANK,
  expandIncludes,
  exportLinks,
  fenceMask,
  hintMask,
  mapLines,
  mapProse,
  markBlanks,
  stripComments,
  substituteVars,
  VAR,
} from './text.ts';
import {
  ACCENT,
  BLANK_FILL,
  BORDER,
  BRAND,
  CODE_FILL,
  CODE_FONT,
  FONT,
  HAIRLINE,
  HEADER_FILL,
  HEADING_FONT,
  MUTED,
  SURFACE,
  TEXT,
} from './theme.ts';

/** Logo files, copied from the design system and the programme (never redrawn). */
export const BRAND_DIR = 'assets/brand';
const LOGO = 'biziness-wordmark-ink.svg';
const PROGRAMME = 'hack4biz-vpbank.png';

/** What goes to the organizers as a PDF printed here, and its name in final/. D01 is slides, made in PowerPoint. */
export const SUBMITTED: Record<string, string> = {
  D02: 'BRD',
  D03: 'Business Flow',
  D04: 'Use Cases',
  D05: 'Wireframes', // [ASM §8-D5]
  D06: 'Sequence Diagrams',
  D07: 'API Specification',
  D08: 'Prompt Engineering',
};

export type Submission = { file: string; name: string; code: string; label: string; pdf: string };

/** The drafts of docs/output that print to final/, in code order. */
export function submissions(dir: string): Submission[] {
  return listSources(dir).flatMap((s) => {
    const label = SUBMITTED[s.code];
    if (!label) return [];
    return [{ file: join(dir, s.name), name: s.name, code: s.code, label, pdf: join(dir, 'final', `${s.code} ${label}.pdf`) }];
  });
}

/** A final/ file this command prints (check.ts leaves its freshness to checkSubmissions). */
export const isPrinted = (file: string) => Object.entries(SUBMITTED).some(([code, label]) => basename(file) === `${code} ${label}.pdf`);

/** `pnpm output:final D3` → the submissions of those codes; all when none given. */
export function filterSubmissions(subs: Submission[], wanted: string[]): Submission[] {
  if (!wanted.length) return subs;
  const want = new Set(wanted.map((w) => (codeOf(w) ?? w).toUpperCase()));
  return subs.filter((s) => want.has(s.code));
}

const TRACE = /§|\bASM\b/;
const LINK = /(!?)\[([^\]]*)\]\((<[^>]*>|[^)\s]*)(?:\s+"[^"]*")?\)/g;
const INTERNAL_CODE = /\bP-[A-Z0-9]{2,}\b|\bSME[-_]?\d+\b/;
const URL = /https?:\/\/\S+/g;
const SNAKE = /\b[a-z][a-z0-9]*_[a-z0-9_]+\b/;
/** Vietnamese words the design system replaces, on anything a reader outside the team sees ("cash buffer" is the BRD's own English). */
const TERMS: [RegExp, string][] = [
  [/cấp tín dụng/i, '"quyết định cho vay"'],
  [/chi trọng yếu/i, '"khoản chi lớn"'],
  [/thông số/i, '"tham số"'],
  [/phê duyệt|được vay|giải ngân/i, '"duyệt lời tư vấn", không hứa khoản vay được duyệt hay giải ngân'],
];

/** What keeps a submission from going to the organizers; `strict` blanks, as everywhere else. Images are read from `dir`. */
export function submissionIssues(name: string, text: string, vars: Record<string, string>, dir: string): Issue[] {
  const issues: Issue[] = [];
  const add = (level: Issue['level'], line: number, msg: string) => issues.push({ level, file: name, line, msg });
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const code = fenceMask(lines);
  const hint = hintMask(lines);
  const seen = lines.join('\n').replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' ')).split('\n');
  seen.forEach((raw, i) => {
    const n = i + 1;
    if (code[i]) return;
    if (hint[i]) return void add('error', n, 'gợi ý cho đội (> 💡) không đi vào bản nộp');
    const blanks = raw.match(BLANK);
    if (blanks) add('strict', n, blanks.join(' '));
    const l = raw.replace(/(`+)[^`\n]*?\1/g, ''); // inline code is the reader's business
    if (TRACE.test(l)) add('error', n, 'trích dẫn đề (§, ASM): bản nộp không ghi mã điều khoản');
    if (INTERNAL_CODE.test(l)) add('warn', n, 'mã nội bộ (mã hồ sơ, mã sản phẩm): chỉ giữ khi ban tổ chức dùng đúng mã đó');
    if (SNAKE.test(l.replace(URL, '').replace(LINK, '').replace(VAR, ''))) add('error', n, 'tên biến hoặc cột kiểu snake_case: thay bằng câu thường');
    for (const m of l.matchAll(LINK)) {
      const href = m[3]!.replace(/^<(.*)>$/, '$1');
      if (TRACE.test(m[2]!)) continue; // already said: a citation
      if (m[1]) {
        if (!isExternal(href) && !existsSync(imagePath(href, dir))) add('error', n, `ảnh không có: ${href}`);
      } else if (!/^(https?:|mailto:|#)/i.test(href)) add('error', n, `link tới file trong repo (${href}): ban tổ chức không mở được`);
    }
    for (const m of l.matchAll(VAR)) {
      if (!Object.hasOwn(vars, m[1]!)) add('error', n, `biến không có: {{${m[1]}}}`);
      else if (new RegExp(BLANK.source).test(vars[m[1]!]!)) add('strict', n, `{{${m[1]}}} chưa có giá trị: [ĐIỀN] ở 00. SUBMISSION.md hoặc BUSINESS_CASE.md`);
    }
    for (const [re, use] of TERMS) if (re.test(l)) add('warn', n, `từ ngoài bộ từ cố định: dùng ${use}`);
  });
  return issues;
}

/** Every submission's issues, plus a PDF that is missing or older than its draft. */
export function checkSubmissions(p: Project, subs: Submission[]): Issue[] {
  return subs.flatMap((s) => {
    const issues = submissionIssues(s.name, readFileSync(s.file, 'utf8'), p.vars, p.dir);
    const pdf = `final/${basename(s.pdf)}`;
    if (!existsSync(s.pdf)) issues.push({ level: 'warn', file: s.name, msg: `chưa có ${pdf}: chạy pnpm output:final` });
    else if (statSync(s.file).mtimeMs > statSync(s.pdf).mtimeMs) issues.push({ level: 'warn', file: s.name, msg: `sửa sau ${pdf}: chạy pnpm output:final` });
    return issues;
  });
}

/** A line `<!-- page -->` (or `<!-- trang mới -->`): what follows starts a new page. */
const PAGE_BREAK = /^\s*<!--\s*(?:trang mới|page)\s*-->\s*$/i;

/** A code the document defines (BR-01, UC-03, US-09, PB-07, MH-02, R-04): a table cell never splits it at its hyphen. */
const ID = /\b[A-Z]{1,3}-\d{2,3}\b/g;

/** The text that prints: page breaks, no comments, variables filled, any stray repo link reduced to its text, blanks marked. */
export function prepareSubmission(text: string, vars: Record<string, string>): string {
  const breaks = mapLines(text.replace(/\r\n/g, '\n'), (l) => (PAGE_BREAK.test(l) ? '<div class="page-break"></div>' : l));
  const md = substituteVars(stripComments(breaks), vars).text;
  return mapProse(markBlanks(exportLinks(md, false)), (s) => s.replace(ID, '<span class="nw">$&</span>'));
}

/** The first `# ` heading leaves the body for the cover; its "D03." prefix goes, the cover carries the code. */
export function splitTitle(md: string): { title: string; body: string } {
  const lines = md.split('\n');
  const code = fenceMask(lines);
  const i = lines.findIndex((l, j) => !code[j] && /^#\s+\S/.test(l));
  if (i < 0) return { title: '', body: md };
  const title = lines[i]!.replace(/^#\s+/, '').replace(/^D\d+\s*[.:·-]\s*/i, '').trim();
  return { title, body: [...lines.slice(0, i), ...lines.slice(i + 1)].join('\n').replace(/^\s*\n/, '') };
}

const CSS = `
@page { size: A4; }
@page wide { size: A4 landscape; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font: 10.5pt/1.4 ${FONT}, sans-serif; color: #${TEXT}; background: #fff; }
.cover { margin: 0 0 8mm; padding: 2mm 0 6mm; border-bottom: 0.75pt solid #${HAIRLINE}; }
.overline { display: flex; align-items: center; gap: 6pt; font: 700 7.5pt/1 ${FONT}, sans-serif; letter-spacing: 0.12em; text-transform: uppercase; color: #${MUTED}; }
.overline::before { content: ''; width: 6pt; height: 6pt; border-radius: 50%; background: #${ACCENT}; }
.cover h1 { font: 400 25pt/1.15 ${HEADING_FONT}, serif; letter-spacing: -0.01em; color: #${BRAND}; margin: 9pt 0 6pt; }
.cover .meta { margin: 0; font-size: 9.5pt; color: #${MUTED}; }
h1, h2, h3, h4, h5, h6 { font-family: ${HEADING_FONT}, serif; font-weight: 400; color: #${BRAND}; break-after: avoid; }
h1 { font-size: 20pt; margin: 0 0 8pt; }
h2 { font-size: 16pt; line-height: 1.25; margin: 16pt 0 6pt; }
h3 { font-size: 12.5pt; line-height: 1.3; margin: 13pt 0 5pt; }
h4, h5, h6 { font-size: 11pt; margin: 10pt 0 4pt; }
p { margin: 0 0 7pt; }
ul, ol { margin: 0 0 8pt; padding-left: 15pt; break-inside: avoid; } /* a use case or a Given/When/Then stays whole */
p:has(+ ul, + ol) { break-after: avoid; }
li { margin: 2pt 0; }
li::marker { color: #${MUTED}; }
a { color: #${BRAND}; text-decoration: none; }
table { border-collapse: collapse; width: 100%; margin: 6pt 0 12pt; font-size: 9pt; line-height: 1.35; font-variant-numeric: tabular-nums; }
th { background: #${HEADER_FILL}; font-weight: 700; }
th:not([align]) { text-align: left; }
th, td { border: 0.75pt solid #${BORDER}; padding: 5pt 7pt; vertical-align: top; }
td[align="right"] { font-family: ${CODE_FONT}, monospace; } /* a number: mono, right-aligned */
tr { break-inside: avoid; }
thead { display: table-header-group; }
code { font-family: ${CODE_FONT}, monospace; background: #${CODE_FILL}; padding: 0 3px; border-radius: 3px; font-size: 0.92em; }
pre { background: #${CODE_FILL}; padding: 9pt 11pt; border-radius: 10px; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 8.5pt; line-height: 1.35; }
pre code { background: none; padding: 0; }
blockquote { margin: 0 0 10pt; padding: 7pt 10pt; background: #${SURFACE}; border: 0.75pt solid #${BORDER}; border-radius: 10px; }
blockquote > :last-child { margin-bottom: 0; }
blockquote p:has(> em:only-child) { text-align: right; color: #${MUTED}; font-size: 9pt; } /* a source line under a figure */
blockquote p:has(> strong:only-child) { break-after: avoid; } /* a figure's title stays with it */
blockquote img { margin: 2pt 0 4pt; }
.note { margin: 4pt 0 12pt; padding: 7pt 10pt; background: #${SURFACE}; border: 0.75pt solid #${BORDER}; border-radius: 10px; }
.note > :last-child { margin-bottom: 0; }
.formula { margin: 6pt 0 12pt; padding: 9pt 11pt; background: #${HEADER_FILL}; border-radius: 10px; text-align: center; font: 700 10.5pt ${CODE_FONT}, monospace; color: #${BRAND}; }
.source { font: 8.5pt ${FONT}, sans-serif; color: #${MUTED}; }
hr { border: 0; border-top: 0.75pt solid #${HAIRLINE}; margin: 14pt 0; }
mark { background: #${BLANK_FILL}; color: inherit; padding: 0 2px; }
.nw { white-space: nowrap; }
img { max-width: 100%; max-height: 140mm; display: block; margin: 6pt auto; }
p:has(> img + img) { display: flex; gap: 8pt; justify-content: center; align-items: flex-start; }
p:has(> img + img) img { min-width: 0; margin: 0; }
.frame { margin: 4pt 0 12pt; padding: 8pt; border: 0.75pt solid #${HAIRLINE}; border-radius: 14px; break-inside: avoid; }
.frame img { margin: 0 auto; }
.frame > p { margin: 0; }
.wide { page: wide; } /* what it holds prints on a landscape page */
.wide img { max-height: 128mm; }
.wide table { font-size: 8.5pt; } /* a wide table (D07's endpoints) keeps its rows short */
.wide th, .wide td { padding: 4pt 6pt; }
.wide td:last-child { white-space: nowrap; } /* "403 CONSENT_REQUIRED" stays on one line */
/* Keep D05 mobile screenshots aligned and desktop controls at a readable size. [ASM §8-D5] */
.screen-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5mm; break-inside: avoid; }
.screen-grid h3 { margin-top: 4pt; }
.screen-grid img { width: 100%; height: 111mm; object-fit: contain; }
.screen-grid section > :last-child { margin-bottom: 0; }
.screen-spread { break-inside: avoid; }
.screen-spread h2 { margin-top: 0; }
.screen-shot img { max-height: 131mm; }
.diagram { margin: 6pt 0 12pt; padding: 10pt; border: 0.75pt solid #${HAIRLINE}; border-radius: 14px; text-align: center; break-inside: avoid; }
.diagram svg { max-width: 100%; max-height: 196mm; height: auto; } /* one page with a heading and a line above it */
.page-break { break-after: page; height: 0; }
`;

export type Cover = { overline: string; title: string; meta: string };

export function submissionHtml(body: string, o: RenderOpts, cover: Cover): string {
  const meta = cover.meta ? `<p class="meta">${esc(cover.meta)}</p>` : '';
  const head = `<header class="cover"><div class="overline">${esc(cover.overline)}</div><h1>${esc(cover.title)}</h1>${meta}</header>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(cover.title)}</title><style>${CSS}</style></head><body>${head}${toHtml(body, o)}</body></html>`;
}

/** The letterhead on every page: Biziness left, the programme right, a hairline under; "Biziness · title" and n / N below. */
export function frame(dir: string, title: string): A4Frame {
  const file = (name: string) => {
    const f = join(dir, BRAND_DIR, name);
    if (!existsSync(f)) throw new Error(`Thiếu logo ${BRAND_DIR}/${name}: chép lại từ design system Biziness`);
    return readFileSync(f).toString('base64');
  };
  const side = 'box-sizing:border-box;width:100%;padding:0 16mm;-webkit-print-color-adjust:exact;print-color-adjust:exact;';
  const header =
    `<div style="${side}margin-top:7mm"><div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:2.5mm;border-bottom:0.5pt solid #${HAIRLINE}">` +
    `<img src="data:image/svg+xml;base64,${file(LOGO)}" style="height:8.5mm;margin:-1.4mm 0 -1.2mm -0.3mm">` +
    `<img src="data:image/png;base64,${file(PROGRAMME)}" style="height:5.2mm"></div></div>`;
  const footer =
    `<div style="${side}display:flex;justify-content:space-between;font-family:${FONT};font-size:7.5pt;color:#${MUTED}">` +
    `<span>Biziness · ${esc(title)}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
  return { header, footer, top: '25mm', bottom: '17mm' };
}

const filled = (v: string | undefined) => {
  const s = (v ?? '').replace(/^`(.*)`$/, '$1').trim();
  return s && !new RegExp(BLANK.source).test(s) ? s : '';
};

/** Prints each submission to its PDF; returns the files written and the problems met. */
export async function buildSubmissions(p: Project, subs: Submission[]): Promise<{ written: string[]; issues: Issue[] }> {
  const written: string[] = [];
  const issues: Issue[] = [];
  const printer = new Printer(join(p.dir, '_export', '.cache'));
  mkdirSync(join(p.dir, 'final'), { recursive: true });
  try {
    for (const s of subs) {
      const text = expandIncludes(readFileSync(s.file, 'utf8').replace(/\r\n/g, '\n'), p.read);
      const { title, body } = splitTitle(prepareSubmission(text, p.vars));
      const diagrams = new Map<string, Diagram>();
      for (const [i, code] of mermaidBlocks(lex(body)).entries()) {
        const d = await printer.diagram(code);
        diagrams.set(code, d);
        if ('error' in d) issues.push({ level: 'error', file: s.name, msg: `sơ đồ mermaid thứ ${i + 1} không vẽ được: ${d.error}` });
      }
      const warned = new Set<string>();
      const warn = (msg: string) => warned.has(msg) || (warned.add(msg), issues.push({ level: 'warn', file: s.name, msg }));
      const name = title || s.label;
      const o: RenderOpts = { dir: p.dir, title: name, diagrams, warn };
      const cover: Cover = {
        overline: `${s.code} · ${s.label}`,
        title: name,
        meta: [filled(p.vars.topic), filled(p.vars.team)].filter(Boolean).join(' · '),
      };
      await printer.pdf(submissionHtml(body, o, cover), s.pdf, false, frame(p.dir, cover.title));
      written.push(s.pdf);
    }
  } finally {
    await printer.close();
  }
  return { written, issues };
}
