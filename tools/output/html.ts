// Markdown → printable HTML (A4 documents, 1280×720 slides). Chromium prints it to PDF (browser.ts).
import { Marked } from 'marked';
import type { Slide } from './blocks.ts';
import type { RenderOpts } from './docx.ts';
import { loadImage } from './images.ts';
import { BORDER, BRAND, CODE_FILL, CODE_FONT, FONT, HEADER_FILL, MARK, MUTED, TEXT } from './theme.ts';

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function toHtml(md: string, o: RenderOpts, inline = false): string {
  const m = new Marked({
    gfm: true,
    renderer: {
      code({ text, lang }) {
        const d = lang?.trim() === 'mermaid' ? o.diagrams.get(text) : undefined;
        if (d && 'svg' in d) return `<div class="diagram">${d.svg}</div>\n`;
        return `<pre><code>${esc(text)}</code></pre>\n`;
      },
      image({ href, text }) {
        const img = loadImage(href, o.dir);
        const src = img ? `data:${img.mime};base64,${img.data.toString('base64')}` : href;
        return `<img src="${esc(src)}" alt="${esc(text)}">`;
      },
    },
  });
  return ((inline ? m.parseInline(md) : m.parse(md)) as string).replace(/\uE000/g, '<mark>').replace(/\uE001/g, '</mark>');
}

const BASE = `
* { box-sizing: border-box; }
body { margin: 0; font-family: ${FONT}, sans-serif; color: #${TEXT}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1, h2, h3, h4, h5, h6 { color: #${BRAND}; break-after: avoid; }
a { color: #${BRAND}; }
mark { background: #${MARK}; color: inherit; padding: 0 1px; }
table { border-collapse: collapse; width: 100%; }
th { background: #${HEADER_FILL}; }
th:not([align]) { text-align: left; }
th, td { border: 1px solid #${BORDER}; padding: 4px 7px; vertical-align: top; }
tr { break-inside: avoid; }
code { font-family: ${CODE_FONT}, monospace; background: #${CODE_FILL}; padding: 0 3px; border-radius: 3px; font-size: 0.92em; }
pre { background: #${CODE_FILL}; padding: 10px 12px; border-radius: 4px; white-space: pre-wrap; overflow-wrap: anywhere; }
pre code { background: none; padding: 0; }
blockquote { margin: 0 0 10px; padding: 2px 12px; border-left: 3px solid #${BORDER}; color: #${MUTED}; }
img { max-width: 100%; }
.diagram { text-align: center; margin: 10px 0; break-inside: avoid; }
.diagram svg { max-width: 100%; height: auto; }
`;

const DOC = `${BASE}
body { font-size: 10.5pt; line-height: 1.45; }
h1 { font-size: 20pt; margin: 0 0 10pt; } h2 { font-size: 15pt; margin: 16pt 0 6pt; } h3 { font-size: 12.5pt; margin: 12pt 0 4pt; }
h4, h5, h6 { font-size: 11pt; margin: 10pt 0 4pt; }
table { font-size: 9pt; margin: 6pt 0 10pt; }
pre { font-size: 8.5pt; line-height: 1.35; }
img { max-height: 140mm; display: block; margin: 6pt auto; }
.diagram svg { max-height: 225mm; } /* one page with its heading: a split diagram is unreadable */
p:has(> img + img) { display: flex; gap: 8pt; justify-content: center; align-items: flex-start; }
p:has(> img + img) img { min-width: 0; margin: 0; }
`;

export function docHtml(md: string, o: RenderOpts): string {
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${esc(o.title)}</title><style>${DOC}</style></head><body>${toHtml(md, o)}</body></html>`;
}

const SLIDES = `${BASE}
@page { size: 1280px 720px; margin: 0; }
.slide { width: 1280px; height: 720px; padding: 40px 64px 52px; position: relative; overflow: hidden; break-after: page;
  display: flex; flex-direction: column; font-size: 24px; line-height: 1.35; }
.slide > h1 { font-size: 36px; margin: 0 0 18px; }
.slide > h1::after { content: ''; display: block; width: 56px; height: 5px; background: #${BRAND}; margin-top: 12px; }
.body { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.body > * { margin: 0 0 10px; }
.body h2, .body h3 { font-size: 1.05em; margin-bottom: 6px; }
.body ul, .body ol { padding-left: 1.2em; }
.body table { font-size: 0.72em; }
.body pre { font-size: 0.6em; }
.body > p:has(img), .body > .diagram { flex: 1 1 0; min-height: 0; display: flex; justify-content: center; gap: 16px; }
.body > p:has(img) img, .body > .diagram svg { max-height: 100%; max-width: 100%; width: auto; height: auto; object-fit: contain; min-height: 0; }
.slide footer { position: absolute; right: 44px; bottom: 18px; font-size: 14px; color: #${MUTED}; }
.slide.first { justify-content: center; padding-left: 120px; }
.slide.first .bar { position: absolute; left: 0; top: 0; bottom: 0; width: 24px; background: #${BRAND}; }
.slide.first > h1 { font-size: 54px; }
.slide.first .body { flex: 0 1 auto; font-size: 26px; color: #${MUTED}; }
`;

/** Shrinks the text of a slide whose body overflows (run in the page before printing). */
export const FIT_SLIDES = `for (const b of document.querySelectorAll('.body')) {
  let size = parseFloat(getComputedStyle(b).fontSize);
  while (b.scrollHeight > b.clientHeight + 1 && size > 13) { size -= 1; b.style.fontSize = size + 'px'; }
}`;

export function slidesHtml(slides: Slide[], o: RenderOpts): string {
  const body = slides
    .map(
      (s, i) =>
        `<section class="slide${i ? '' : ' first'}">${i ? '' : '<div class="bar"></div>'}${s.title ? `<h1>${toHtml(s.title, o, true)}</h1>` : ''}` +
        `<div class="body">${toHtml(s.body, o)}</div><footer>${i + 1}</footer></section>`,
    )
    .join('\n');
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${esc(o.title)}</title><style>${SLIDES}</style></head><body>${body}</body></html>`;
}
