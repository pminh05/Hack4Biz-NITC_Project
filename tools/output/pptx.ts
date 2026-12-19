// D01 slides → PowerPoint (.pptx), 16:9, ≤ 10 slides [ASM §8-D1]. Slide 1 is the title slide; text sits on top,
// tables, images and diagrams share the space below; `Note:` becomes the speaker notes.
// Look: the Biziness design system (final/README.md, "Branding rules"): Biziness wordmark left and the
// Hack4Biz × VPBank logo right above a hairline on every slide, titles in a serif, Iris; "n / N" in mono.
import JSZip from 'jszip';
import { Lexer } from 'marked';
import PptxGenJS from 'pptxgenjs';
import type { Slide } from './blocks.ts';
import type { RenderOpts } from './docx.ts';
import { fit, loadImage } from './images.ts';
import { colWeights, itemTokens, lex, onlyImages, plainText, type Run, runs, type T } from './runs.ts';
import { ACCENT, BRAND, CODE_FONT, FONT, HAIRLINE, HEADER_FILL, MARK, MUTED, TEXT } from './theme.ts';

type TextProps = PptxGenJS.TextProps;
type Pic = { data: string; w: number; h: number; grow: number }; // natural size in inches at 96 dpi, how far it may grow
type Visual = { table: T } | { pics: Pic[] };

const W = 10;
const H = 5.625;
const M = 0.5;
const TOP = 1.3;
const BOTTOM = H - 0.4;
/** Newsreader is not on the judges' machines; Cambria ships with Office (Georgia breaks Vietnamese marks). */
const HEADING_FONT = 'Cambria';
/** The logos, as PNG: PowerPoint shows an SVG only beside a raster copy. */
const LOGOS = { left: 'assets/brand/biziness-wordmark-ink.png', right: 'assets/brand/hack4biz-vpbank.png' };
const LOGO_H = 0.22;
const OVERLINE = 'D01 · PROJECT OVERVIEW';

function textRuns(list: Run[], base: TextProps['options'] = {}): TextProps[] {
  return list.map((r) => ({
    text: r.br ? '\n' : r.image ? `[${r.image.alt}]` : r.text,
    options: {
      ...base,
      bold: r.bold || base?.bold,
      italic: r.italic || base?.italic,
      ...(r.strike ? { strike: 'sngStrike' as const } : {}),
      ...(r.code ? { fontFace: CODE_FONT } : {}),
      ...(r.mark ? { highlight: MARK } : {}),
      ...(r.href ? { hyperlink: { url: r.href } } : {}),
    },
  }));
}

/**
 * One paragraph. pptxgenjs starts a new paragraph on any run carrying `bullet`, so paragraph options (`first`:
 * bullet, indent level) go on the first run only, with `align` to mark the start; the last run ends the line.
 */
function para(list: Run[], opts: TextProps['options'] = {}, first: TextProps['options'] = {}): TextProps[] {
  const out = textRuns(list.length ? list : [{ text: ' ' }], opts);
  out[0]!.options = { ...out[0]!.options, ...first, align: 'left', paraSpaceAfter: 4 };
  out.at(-1)!.options = { ...out.at(-1)!.options, breakLine: true };
  return out;
}

function pic(src: string, o: RenderOpts): Pic | null {
  const img = loadImage(src, o.dir);
  if (!img || img.type === 'svg') {
    o.warn(`ảnh không nhúng được vào .pptx: ${src}`);
    return null;
  }
  return { data: `${img.mime};base64,${img.data.toString('base64')}`, w: img.width / 96, h: img.height / 96, grow: 1 };
}

/** Text paragraphs and visuals of a slide body, in order of appearance. */
function collect(tokens: T[], o: RenderOpts, text: TextProps[], visuals: Visual[], level = 0, quote = false): void {
  const addPics = (pics: Pic[]) => {
    const last = visuals.at(-1);
    if (last && 'pics' in last) last.pics.push(...pics);
    else visuals.push({ pics });
  };
  for (const t of tokens) {
    if (t.type === 'paragraph' || t.type === 'text') {
      const imgs = t.type === 'paragraph' ? onlyImages(t) : null;
      if (imgs) addPics(imgs.map((i) => pic(i.src, o)).filter((p): p is Pic => p !== null));
      else text.push(...para(runs(t.tokens ?? [t]), { italic: quote, color: quote ? MUTED : TEXT }));
    } else if (t.type === 'heading') text.push(...para(runs(t.tokens), { bold: true, color: BRAND }));
    else if (t.type === 'list')
      (t.items as T[]).forEach((item, n) =>
        itemTokens(item).forEach((b) => {
          if (b.type === 'list') collect([b], o, text, visuals, level + 1);
          else if (b.type === 'text' || b.type === 'paragraph')
            text.push(...para(runs(b.tokens), {}, { bullet: t.ordered ? { type: 'number', numberStartAt: n + 1 } : { indent: 18 }, indentLevel: level }));
          else collect([b], o, text, visuals, level);
        }),
      );
    else if (t.type === 'table') visuals.push({ table: t });
    else if (t.type === 'blockquote') collect((t.tokens ?? []) as T[], o, text, visuals, level, true);
    else if (t.type === 'code') {
      const d = t.lang?.trim() === 'mermaid' ? o.diagrams.get(t.text) : undefined;
      if (d && 'png' in d) addPics([{ data: `image/png;base64,${d.png.toString('base64')}`, w: d.width / 96, h: d.height / 96, grow: 2 }]); // the PNG is drawn at 2×
      else (t.text as string).split('\n').forEach((l) => text.push(...para([{ text: l, code: true }], { fontSize: 11 })));
    } else if (t.type === 'html' && t.raw.replace(/<[^>]*>/g, '').trim()) text.push(...para([{ text: t.raw.replace(/<[^>]*>/g, '').trim() }]));
  }
}

/** Lines the text takes at a font size in a box `w` inches wide. */
function lines(text: TextProps[], size: number, w: number): number {
  const perLine = (w * 72) / (size * 0.52);
  let n = 0;
  let cur = 0;
  for (const t of text) {
    cur += (t.text ?? '').length;
    if (t.options?.breakLine) {
      n += Math.max(1, Math.ceil(cur / perLine));
      cur = 0;
    }
  }
  return n + (cur ? Math.ceil(cur / perLine) : 0);
}
const height = (text: TextProps[], size: number, w: number) => (lines(text, size, w) * size * 1.3) / 72 + 0.15;

const tableSize = (rows: number) => (rows > 9 ? 9 : rows > 6 ? 10 : 12);

/** Height of a table on the slide, from the lines its longest cell per row wraps to. */
function tableHeight(t: T): number {
  const rows: T[][] = [t.header, ...t.rows];
  const size = tableSize(rows.length);
  const weights = colWeights(t);
  const sum = weights.reduce((a, b) => a + b, 0);
  const perInch = 72 / (size * 0.5);
  const lines = (r: T[]) => Math.max(1, ...r.map((c, i) => Math.ceil((c.text.length || 1) / (perInch * (((W - 2 * M) * weights[i]!) / sum - 0.1)))));
  return rows.reduce((h, r) => h + (lines(r) * size * 1.25) / 72 + 0.1, 0);
}

function addTable(slide: PptxGenJS.Slide, t: T, y: number): number {
  const rows: T[][] = [t.header, ...t.rows];
  const weights = colWeights(t);
  const sum = weights.reduce((a, b) => a + b, 0);
  const data = rows.map((r, ri) =>
    r.map((cell) => ({
      text: textRuns(runs(cell.tokens), { bold: ri === 0, color: ri === 0 ? BRAND : TEXT }),
      options: { fill: { color: ri === 0 ? HEADER_FILL : 'FFFFFF' }, valign: 'middle' as const },
    })),
  );
  const colW = weights.map((wt) => ((W - 2 * M) * wt) / sum);
  slide.addTable(data, { x: M, y, w: W - 2 * M, colW, fontFace: FONT, fontSize: tableSize(rows.length), border: { type: 'solid', pt: 0.5, color: 'DEDAD2' }, margin: 0.05, autoPage: false });
  return tableHeight(t);
}

/** Images side by side, centred, scaled to fit `h` (a diagram may grow up to `grow`). */
function addPics(slide: PptxGenJS.Slide, pics: Pic[], y: number, h: number): number {
  const gap = 0.2;
  const cw = (W - 2 * M - gap * (pics.length - 1)) / pics.length;
  const sizes = pics.map((p) => fit(p.w * 100, p.h * 100, Math.min(cw, p.w * p.grow) * 100, Math.min(h, p.h * p.grow) * 100));
  let x = (W - (sizes.reduce((a, b) => a + b.width / 100, 0) + gap * (pics.length - 1))) / 2;
  pics.forEach((p, i) => {
    const { width, height: hh } = sizes[i]!;
    slide.addImage({ data: p.data, x, y, w: width / 100, h: hh / 100 });
    x += width / 100 + gap;
  });
  return Math.max(...sizes.map((z) => z.height / 100));
}

/** Wordmark left, Hack4Biz × VPBank right, a hairline under them; "n / N" bottom right. */
function addFrame(pptx: PptxGenJS, slide: PptxGenJS.Slide, index: number, total: number, o: RenderOpts) {
  for (const side of ['left', 'right'] as const) {
    const img = loadImage(LOGOS[side], o.dir);
    if (!img) {
      if (index === 0) o.warn(`thiếu logo cho .pptx: ${LOGOS[side]}`);
      continue;
    }
    const w = (LOGO_H * img.width) / img.height;
    slide.addImage({ data: `${img.mime};base64,${img.data.toString('base64')}`, x: side === 'left' ? M : W - M - w, y: 0.2, w, h: LOGO_H });
  }
  slide.addShape(pptx.ShapeType.line, { x: M, y: 0.55, w: W - 2 * M, h: 0, line: { color: HAIRLINE, width: 0.75 } });
  slide.addText(`${index + 1} / ${total}`, { x: W - M - 1, y: H - 0.38, w: 1, h: 0.25, fontFace: CODE_FONT, fontSize: 9, color: MUTED, align: 'right' });
}

function addSlide(pptx: PptxGenJS, s: Slide, index: number, total: number, o: RenderOpts) {
  const slide = pptx.addSlide();
  const first = index === 0;
  const text: TextProps[] = [];
  const visuals: Visual[] = [];
  collect(lex(s.body), o, text, visuals);
  if (s.notes) slide.addNotes(lex(s.notes).map((t) => (t.type === 'list' ? (t.items as T[]).map((i) => `• ${plainText(i.tokens)}`).join('\n') : plainText(t.tokens ?? [t]))).filter(Boolean).join('\n\n'));
  addFrame(pptx, slide, index, total, o);

  const title = textRuns(runs(Lexer.lexInline(s.title)));
  let y = TOP;
  if (first) {
    // The overline: one Saffron dot, then the product code and name in mono.
    slide.addShape(pptx.ShapeType.ellipse, { x: M, y: 1.26, w: 0.11, h: 0.11, fill: { color: ACCENT }, line: { color: ACCENT, width: 0 } });
    slide.addText(OVERLINE, { x: M + 0.2, y: 1.17, w: 5, h: 0.3, fontFace: CODE_FONT, fontSize: 11, color: MUTED, charSpacing: 1, margin: 0, valign: 'middle' });
    slide.addText(title, { x: M, y: 1.5, w: W - 2 * M, h: 1.35, fontFace: HEADING_FONT, fontSize: 38, color: BRAND, valign: 'top', fit: 'shrink', margin: 0 });
    y = 2.95;
  } else if (s.title) {
    slide.addText(title, { x: M, y: 0.62, w: W - 2 * M, h: 0.6, fontFace: HEADING_FONT, fontSize: 26, color: BRAND, valign: 'middle', fit: 'shrink', margin: 0 });
  }
  const area = BOTTOM - y;
  const tw = W - 2 * M;
  if (text.length) {
    const sizes = first ? [16, 14, 13] : [18, 16, 14, 12, 11];
    const room = visuals.length ? area * 0.45 : area;
    const size = sizes.find((f) => height(text, f, tw) <= room) ?? sizes.at(-1)!;
    const h = Math.min(room, Math.max(0.5, height(text, size, tw)));
    slide.addText(text, { x: M, y, w: tw, h: visuals.length ? h : area, fontFace: FONT, fontSize: size, color: TEXT, valign: 'top', fit: 'shrink' });
    y += h + 0.1;
  }
  // Tables take the height they need; rows of pictures share what is left.
  const tables = visuals.reduce((a, v) => a + ('table' in v ? tableHeight(v.table) + 0.1 : 0), 0);
  const picRows = visuals.filter((v) => 'pics' in v && v.pics.length).length;
  const share = Math.max(0.8, (BOTTOM - y - tables) / Math.max(1, picRows) - 0.1);
  for (const v of visuals) {
    if ('table' in v) y += addTable(slide, v.table, y) + 0.1;
    else if (v.pics.length) y += addPics(slide, v.pics, y, share) + 0.1;
  }
}

export async function toPptx(slides: Slide[], o: RenderOpts): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.title = o.title;
  pptx.theme = { headFontFace: HEADING_FONT, bodyFontFace: FONT };
  slides.forEach((s, i) => addSlide(pptx, s, i, slides.length, o));
  return oneParagraphProps((await pptx.write({ outputType: 'nodebuffer' })) as Uint8Array);
}

/**
 * pptxgenjs writes an `<a:pPr>` before every run of a paragraph, not only the first: PowerPoint then reports the
 * file as needing repair. Keeps the first one of each paragraph.
 */
async function oneParagraphProps(data: Uint8Array): Promise<Buffer> {
  const zip = await JSZip.loadAsync(data);
  const PPR = /<a:pPr\b[^>]*?(?:\/>|>[\s\S]*?<\/a:pPr>)/g;
  for (const name of Object.keys(zip.files).filter((n) => /^ppt\/(slides|notesSlides)\/[^/]+\.xml$/.test(n))) {
    const xml = await zip.file(name)!.async('string');
    zip.file(name, xml.replace(/<a:p>([\s\S]*?)<\/a:p>/g, (_, inner: string) => `<a:p>${inner.replace(PPR, (m, at: number) => (at === 0 ? m : ''))}</a:p>`));
  }
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
