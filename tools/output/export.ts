// Writes <dir>/_export/: .pptx/.docx/.pdf/.xlsx/.md per source, diagrams as .svg and .png, then final/ overrides [ASM §8].
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Slide, splitSlides } from './blocks.ts';
import { Printer } from './browser.ts';
import { finalFiles } from './check.ts';
import { type RenderOpts, toDocx } from './docx.ts';
import { docHtml, slidesHtml } from './html.ts';
import type { Diagram } from './images.ts';
import { toPptx } from './pptx.ts';
import type { Issue, Project } from './project.ts';
import { lex, mermaidBlocks, plainText } from './runs.ts';
import type { Source } from './sources.ts';
import { businessCaseXlsx } from './xlsx.ts';

/** Exports the sources; returns the files written (relative to _export) and the problems met on the way. */
export async function exportAll(p: Project, sources: Source[]): Promise<{ written: string[]; issues: Issue[] }> {
  const out = join(p.dir, '_export');
  mkdirSync(join(out, 'diagrams'), { recursive: true });
  const printer = new Printer(join(out, '.cache'));
  const written: string[] = [];
  const issues: Issue[] = [];
  const write = (name: string, data: Buffer | string) => {
    writeFileSync(join(out, name), data);
    written.push(name);
  };
  try {
    for (const s of sources) {
      if (s.kind === 'vars') continue;
      const md = p.prepare(s);
      if (s.kind === 'readme') {
        write(`${s.stem}.md`, md);
        continue;
      }
      const tokens = lex(md);
      const warned = new Set<string>();
      const warn = (msg: string) => warned.has(msg) || (warned.add(msg), issues.push({ level: 'warn', file: s.name, msg }));
      const diagrams = new Map<string, Diagram>();
      for (const [i, code] of mermaidBlocks(tokens).entries()) {
        const d = await printer.diagram(code);
        diagrams.set(code, d);
        if ('error' in d) issues.push({ level: 'error', file: s.name, msg: `sơ đồ mermaid thứ ${i + 1} không vẽ được: ${d.error}` });
        else {
          write(`diagrams/${s.code}-${i + 1}.svg`, `<?xml version="1.0" encoding="UTF-8"?>\n${d.svg}`);
          write(`diagrams/${s.code}-${i + 1}.png`, d.png);
        }
      }
      const h1 = tokens.find((t) => t.type === 'heading');
      const o: RenderOpts = { dir: p.dir, title: h1 ? plainText(h1.tokens) : s.stem, diagrams, warn };
      if (s.kind === 'slides') {
        const slides: Slide[] = splitSlides(md);
        write(`${s.stem}.pptx`, await toPptx(slides, o));
        await printer.pdf(slidesHtml(slides, o), join(out, `${s.stem}.pdf`), true);
      } else {
        if (s.kind === 'business-case' && p.bc) write(`${s.stem}.xlsx`, await businessCaseXlsx(p.bc));
        else write(`${s.stem}.docx`, await toDocx(md, o));
        await printer.pdf(docHtml(md, o), join(out, `${s.stem}.pdf`), false);
      }
      written.push(`${s.stem}.pdf`);
    }
  } finally {
    await printer.close();
  }
  // A file in final/ (a submission PDF, a hand-finished deck) replaces the generated one (check.ts warns when its .md is newer).
  const codes = new Set(sources.map((s) => s.code));
  for (const f of finalFiles(p.dir).filter((f) => codes.has(f.code))) {
    copyFileSync(f.file, join(out, f.out));
    written.push(`${f.out} (từ final/)`);
  }
  return { written, issues };
}
