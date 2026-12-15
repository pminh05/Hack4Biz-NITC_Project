// Markdown → Word (.docx): A4, Arial, Iris headings, page numbers, shaded table headers, images to page width,
// blanks highlighted yellow. D2 must be .docx [ASM §8-D2]; D3–D8 and D11 get one too.
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  PageNumber,
  Paragraph,
  type ParagraphChild,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { type Diagram, fit, loadImage } from './images.ts';
import { colWeights, itemTokens, lex, onlyImages, runs, type T } from './runs.ts';
import { BORDER, BRAND, CODE_FILL, CODE_FONT, FONT, HEADER_FILL, MUTED, TEXT } from './theme.ts';

export type RenderOpts = { dir: string; title: string; diagrams: Map<string, Diagram>; warn: (msg: string) => void };
type Ctx = RenderOpts & { lists: number; size?: number; quote?: boolean };

const WIDTH = 9638; // twips inside A4 with 2 cm margins
const PX_W = 642; // the same width in pixels (96 dpi)
const PX_H = 530; // 14 cm: a phone screenshot keeps half a page
const DIAGRAM_H = 830; // 22 cm: a diagram takes a page with its heading, never split
const HEADINGS = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6];
const shade = (fill: string) => ({ fill, type: ShadingType.CLEAR, color: 'auto' });
const line = { style: BorderStyle.SINGLE, size: 4, color: BORDER };

function image(src: string, alt: string, c: Ctx, maxW = PX_W): ParagraphChild {
  const img = loadImage(src, c.dir);
  if (!img || img.type === 'svg') {
    c.warn(`ảnh không nhúng được vào .docx: ${src}`);
    return new TextRun({ text: `[${alt || src}]`, italics: true, color: MUTED });
  }
  return new ImageRun({ type: img.type, data: img.data, transformation: fit(img.width, img.height, maxW, PX_H) });
}

function inline(tokens: T[] | undefined, c: Ctx, extra: { bold?: boolean } = {}): ParagraphChild[] {
  return runs(tokens).map((r) => {
    if (r.br) return new TextRun({ break: 1 });
    if (r.image) return image(r.image.src, r.image.alt, c, c.size ? 220 : PX_W);
    const run = new TextRun({
      text: r.text,
      bold: r.bold || extra.bold,
      italics: r.italic || c.quote,
      strike: r.strike,
      size: c.size,
      ...(r.code ? { font: CODE_FONT, shading: shade(CODE_FILL) } : {}),
      ...(r.mark ? { highlight: 'yellow' as const } : {}),
      ...(r.href ? { style: 'Hyperlink' } : {}),
    });
    return r.href ? new ExternalHyperlink({ link: r.href, children: [run] }) : run;
  });
}

function code(t: T, c: Ctx): Paragraph[] {
  const d = t.lang?.trim() === 'mermaid' ? c.diagrams.get(t.text) : undefined;
  if (d && 'png' in d)
    return [new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ type: 'png', data: d.png, transformation: fit(d.width, d.height, PX_W, DIAGRAM_H) })] })];
  const lines: string[] = t.text.split('\n');
  return [
    new Paragraph({
      shading: shade(CODE_FILL),
      spacing: { before: 80, after: 120 },
      children: lines.map((l, i) => new TextRun({ text: l, font: CODE_FONT, size: 16, ...(i ? { break: 1 } : {}) })),
    }),
  ];
}

function table(t: T, c: Ctx): Table {
  const weights = colWeights(t);
  const sum = weights.reduce((a: number, b: number) => a + b, 0);
  const widths: number[] = weights.map((w: number) => Math.round((WIDTH * w) / sum));
  const align = (a: string | null) => (a === 'right' ? AlignmentType.RIGHT : a === 'center' ? AlignmentType.CENTER : AlignmentType.LEFT);
  const row = (cells: T[], head: boolean) =>
    new TableRow({
      tableHeader: head,
      cantSplit: true,
      children: widths.map(
        (w, i) =>
          new TableCell({
            width: { size: w, type: WidthType.DXA },
            margins: { top: 40, bottom: 40, left: 80, right: 80 },
            ...(head ? { shading: shade(HEADER_FILL) } : {}),
            children: [new Paragraph({ alignment: align(t.align[i]), children: inline(cells[i]?.tokens, { ...c, size: 18 }, { bold: head }) })],
          }),
      ),
    });
  return new Table({
    width: { size: WIDTH, type: WidthType.DXA },
    columnWidths: widths,
    borders: { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line },
    rows: [row(t.header, true), ...t.rows.map((r: T[]) => row(r, false))],
  });
}

function list(t: T, c: Ctx, level: number): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  const instance = t.ordered ? ++c.lists : 0;
  for (const item of t.items as T[]) {
    let first = true;
    for (const b of itemTokens(item)) {
      if (b.type === 'list') out.push(...list(b, c, level + 1));
      else if (b.type === 'text' || b.type === 'paragraph') {
        const mark = first ? (t.ordered ? { numbering: { reference: 'ol', level, instance } } : { bullet: { level } }) : { indent: { left: 360 * (level + 2) } };
        out.push(new Paragraph({ ...mark, spacing: { after: 60 }, children: inline(b.tokens, c) }));
        first = false;
      } else out.push(...blocks([b], c));
    }
  }
  return out;
}

function blocks(tokens: T[], c: Ctx): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  const quote = c.quote ? { indent: { left: 400 }, border: { left: { ...line, size: 12, space: 8 } } } : {};
  for (const t of tokens) {
    if (t.type === 'heading') out.push(new Paragraph({ heading: HEADINGS[t.depth - 1], children: inline(t.tokens, c) }));
    else if (t.type === 'paragraph') {
      const imgs = onlyImages(t);
      if (imgs) out.push(...imgs.map((i) => new Paragraph({ alignment: AlignmentType.CENTER, children: [image(i.src, i.alt, c)] })));
      else out.push(new Paragraph({ ...quote, children: inline(t.tokens, c) }));
    } else if (t.type === 'list') out.push(...list(t, c, 0));
    else if (t.type === 'table') out.push(table(t, c), new Paragraph({}));
    else if (t.type === 'code') out.push(...code(t, c));
    else if (t.type === 'blockquote') out.push(...blocks((t.tokens ?? []) as T[], { ...c, quote: true }));
    else if (t.type === 'hr') out.push(new Paragraph({ border: { bottom: { ...line, space: 1 } } }));
    else if (t.type === 'html' && t.raw.replace(/<[^>]*>/g, '').trim()) out.push(new Paragraph({ children: [new TextRun(t.raw.replace(/<[^>]*>/g, '').trim())] }));
    else if (t.type === 'text') out.push(new Paragraph({ ...quote, children: inline(t.tokens ?? [t], c) }));
  }
  return out;
}

const heading = (size: number, before: number) => ({
  run: { font: FONT, size, bold: true, color: BRAND },
  paragraph: { spacing: { before, after: 120 }, keepNext: true },
});

export async function toDocx(md: string, o: RenderOpts): Promise<Buffer> {
  const doc = new Document({
    title: o.title,
    creator: 'Vona',
    styles: {
      default: {
        document: { run: { font: FONT, size: 21, color: TEXT }, paragraph: { spacing: { after: 120, line: 276 } } },
        heading1: heading(32, 360),
        heading2: heading(28, 300),
        heading3: heading(24, 240),
        heading4: heading(22, 200),
        heading5: heading(21, 160),
        heading6: heading(21, 160),
        hyperlink: { run: { color: BRAND, underline: {} } },
      },
    },
    numbering: {
      config: [
        {
          reference: 'ol',
          levels: [0, 1, 2, 3].map((level) => ({
            level,
            format: LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 360 * (level + 2), hanging: 360 } } },
          })),
        },
      ],
    },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
        footers: {
          default: new Footer({
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES], size: 16, color: MUTED })] })],
          }),
        },
        children: blocks(lex(md), { ...o, lists: 0 }),
      },
    ],
  });
  return Packer.toBuffer(doc);
}
