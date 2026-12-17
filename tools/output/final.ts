// `pnpm output:final`: the submission PDFs [ASM §8]. Each final/<code> <Name>.md is the text the organizers read;
// it prints to final/<same name>.pdf in the print style of the Biziness design system (section Print, "Tài liệu A4"),
// with the Biziness and Hack4Biz × VPBank logos on every page. The rules a submission keeps: docs/output/README.md,
// section "Bản nộp".
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { type A4Frame, Printer } from './browser.ts';
import type { RenderOpts } from './docx.ts';
import { esc, toHtml } from './html.ts';
import { type Diagram, imagePath, isExternal } from './images.ts';
import type { Issue, Project } from './project.ts';
import { lex, mermaidBlocks } from './runs.ts';
import { codeOf } from './sources.ts';
import { BLANK, exportLinks, fenceMask, hintMask, mapLines, mapProse, markBlanks, stripComments, substituteVars, VAR } from './text.ts';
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

/** Logo files, copied from the design system (never redrawn): the wordmark for paper, the programme's logos. */
export const BRAND_DIR = 'assets/brand';
const LOGO = 'biziness-wordmark-ink.svg';
const PROGRAMME = 'hack4biz-vpbank.png';

export type Submission = { file: string; name: string; code: string; label: string; pdf: string };

/** final/*.md named by a product code ("D03 Business Flow.md"), README.md aside. */
export function submissions(dir: string): Submission[] {
  const d = join(dir, 'final');
  if (!existsSync(d)) return [];
  return readdirSync(d, { withFileTypes: true })
    .filter((e) => e.isFile() && /\.md$/i.test(e.name) && e.name.toLowerCase() !== 'readme.md')
    .flatMap((e) => {
      const code = codeOf(e.name);
      if (!code) return [];
      const stem = e.name.replace(/\.md$/i, '');
      const label = stem.replace(/^(d\d+|business[\s_-]?case)[\s.\-_]*/i, '').trim();
      return [{ file: join(d, e.name), name: `final/${e.name}`, code, label, pdf: join(d, `${stem}.pdf`) }];
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** `pnpm output final D3` → the submissions of those codes; all when none given. */
export function filterSubmissions(subs: Submission[], wanted: string[]): Submission[] {
  if (!wanted.length) return subs;
  const want = new Set(wanted.map((w) => (/^bc$/i.test(w) ? 'BUSINESS_CASE' : (codeOf(w) ?? w).toUpperCase())));
  return subs.filter((s) => want.has(s.code));
}

const TRACE = /§|\bASM\b/;
const LINK = /(!?)\[([^\]]*)\]\((<[^>]*>|[^)\s]*)(?:\s+"[^"]*")?\)/g;
const INTERNAL_CODE = /\bP-[A-Z0-9]{2,}\b|\bSME[-_]?\d+\b/;
const URL = /https?:\/\/\S+/g;
const SNAKE = /\b[a-z][a-z0-9]*_[a-z0-9_]+\b/;
/** Words the design system replaces, on anything a reader outside the team sees. */
const TERMS: [RegExp, string][] = [
  [/cấp tín dụng/i, '"quyết định cho vay"'],
  [/chi trọng yếu/i, '"khoản chi lớn"'],
  [/\bbuffer\b/i, '"mức nên giữ"'],
  [/thông số/i, '"tham số"'],
  [/phê duyệt|được vay|giải ngân/i, '"duyệt lời tư vấn", không hứa khoản vay được duyệt hay giải ngân'],
];

/** What keeps a submission from going to the organizers; `strict` blanks, as everywhere else. */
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
    if (INTERNAL_CODE.test(l)) add('error', n, 'mã nội bộ (mã hồ sơ, mã sản phẩm): thay bằng tên hoặc câu thường');
    if (SNAKE.test(l.replace(URL, '').replace(LINK, '').replace(VAR, ''))) add('error', n, 'tên biến hoặc cột kiểu snake_case: thay bằng câu thường');
    for (const m of l.matchAll(LINK)) {
      const href = m[3]!.replace(/^<(.*)>$/, '$1');
      if (TRACE.test(m[2]!)) continue; // already said: a citation
      if (m[1]) {
        if (!isExternal(href) && !existsSync(imagePath(href, join(dir, 'final')))) add('error', n, `ảnh không có: ${href}`);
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

/** Every submission's issues, plus a PDF that is missing or older than its .md. */
export function checkSubmissions(p: Project, subs: Submission[]): Issue[] {
  return subs.flatMap((s) => {
    const issues = submissionIssues(s.name, readFileSync(s.file, 'utf8'), p.vars, p.dir);
    if (s.code === 'D01') issues.push({ level: 'warn', file: s.name, msg: 'D01 là slide: bản nộp làm bằng PowerPoint, lệnh này không in' });
    else if (!existsSync(s.pdf)) issues.push({ level: 'warn', file: s.name, msg: 'chưa có PDF: chạy pnpm output:final' });
    else if (statSync(s.file).mtimeMs > statSync(s.pdf).mtimeMs)
      issues.push({ level: 'warn', file: s.name, msg: 'file .md mới hơn PDF: chạy pnpm output:final' });
    return issues;
  });
}

/** A line `<!-- trang mới -->` (or `<!-- page -->`): what follows starts a new page. */
const PAGE_BREAK = /^\s*<!--\s*(?:trang mới|page)\s*-->\s*$/i;

/** A code the document defines (BR-01, UC-03, US-09, PB-07, MH-02, R-04): a table cell never splits it at its hyphen. */
const ID = /\b[A-Z]{1,3}-\d{2,3}\b/g;

/** The text that prints: page breaks, no comments, variables filled, any stray repo link reduced to its text, blanks marked. */
export function prepareSubmission(text: string, vars: Record<string, string>): string {
  const breaks = mapLines(text.replace(/\r\n/g, '\n'), (l) => (PAGE_BREAK.test(l) ? '<div class="page-break"></div>' : l));
  const md = substituteVars(stripComments(breaks), vars).text;
  return mapProse(markBlanks(exportLinks(md, false)), (s) => s.replace(ID, '<span class="nw">$&</span>'));
}

/** The first `# ` heading leaves the body for the cover; its "D03." prefix goes, the overline carries the code. */
export function splitTitle(md: string): { title: string; body: string } {
  const lines = md.split('\n');
  const code = fenceMask(lines);
  const i = lines.findIndex((l, j) => !code[j] && /^#\s+\S/.test(l));
  if (i < 0) return { title: '', body: md };
  const title = lines[i]!.replace(/^#\s+/, '').replace(/^D\d+\s*[.:·-]\s*/i, '').trim();
  return { title, body: [...lines.slice(0, i), ...lines.slice(i + 1)].join('\n').replace(/^\s*\n/, '') };
}

const CSS = `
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
tr { break-inside: avoid; }
code { font-family: ${CODE_FONT}, monospace; background: #${CODE_FILL}; padding: 0 3px; border-radius: 3px; font-size: 0.92em; }
pre { background: #${CODE_FILL}; padding: 9pt 11pt; border-radius: 10px; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 8.5pt; line-height: 1.35; }
pre code { background: none; padding: 0; }
blockquote { margin: 0 0 10pt; padding: 7pt 10pt; background: #${SURFACE}; border: 0.75pt solid #${BORDER}; border-radius: 10px; color: #${MUTED}; }
blockquote > :last-child { margin-bottom: 0; }
hr { border: 0; border-top: 0.75pt solid #${HAIRLINE}; margin: 14pt 0; }
mark { background: #${BLANK_FILL}; color: inherit; padding: 0 2px; }
.nw { white-space: nowrap; }
img { max-width: 100%; max-height: 140mm; display: block; margin: 6pt auto; }
p:has(> img + img) { display: flex; gap: 8pt; justify-content: center; align-items: flex-start; }
p:has(> img + img) img { min-width: 0; margin: 0; }
.diagram { margin: 6pt 0 12pt; padding: 10pt; border: 0.75pt solid #${HAIRLINE}; border-radius: 14px; text-align: center; break-inside: avoid; }
.diagram svg { max-width: 100%; max-height: 188mm; height: auto; } /* one page with a heading and a line above it */
.page-break { break-after: page; height: 0; }
`;

export type Cover = { overline: string; title: string; meta: string };

export function submissionHtml(body: string, o: RenderOpts, cover: Cover): string {
  const meta = cover.meta ? `<p class="meta">${esc(cover.meta)}</p>` : '';
  const head = `<header class="cover"><div class="overline">${esc(cover.overline)}</div><h1>${esc(cover.title)}</h1>${meta}</header>`;
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${esc(cover.title)}</title><style>${CSS}</style></head><body>${head}${toHtml(body, o)}</body></html>`;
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
  try {
    for (const s of subs) {
      if (s.code === 'D01') continue;
      const { title, body } = splitTitle(prepareSubmission(readFileSync(s.file, 'utf8'), p.vars));
      const diagrams = new Map<string, Diagram>();
      for (const [i, code] of mermaidBlocks(lex(body)).entries()) {
        const d = await printer.diagram(code);
        diagrams.set(code, d);
        if ('error' in d) issues.push({ level: 'error', file: s.name, msg: `sơ đồ mermaid thứ ${i + 1} không vẽ được: ${d.error}` });
      }
      const warned = new Set<string>();
      const warn = (msg: string) => warned.has(msg) || (warned.add(msg), issues.push({ level: 'warn', file: s.name, msg }));
      const o: RenderOpts = { dir: join(p.dir, 'final'), title: title || s.label, diagrams, warn };
      const cover: Cover = {
        overline: [s.code === 'BUSINESS_CASE' ? '' : s.code, s.label].filter(Boolean).join(' · '),
        title: title || s.label,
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
