// Local images referenced by the Markdown (`![…](assets/…)`): bytes, type and pixel size for Word, PowerPoint and PDF.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type Img = { data: Buffer; type: 'png' | 'jpg' | 'gif' | 'svg'; mime: string; width: number; height: number };
/** A rendered ```mermaid block: SVG text and a PNG at 2× (width and height are the SVG's CSS pixels). */
export type Diagram = { svg: string; png: Buffer; width: number; height: number } | { error: string };

export const isExternal = (src: string) => /^(https?:|data:)/i.test(src);

/** Path of an image relative to the docs folder (`%20` and `<…>` allowed). */
export const imagePath = (src: string, dir: string) => resolve(dir, decodeURI(src.replace(/^<(.*)>$/, '$1')));

function jpegSize(b: Buffer): [number, number] {
  for (let i = 2; i + 9 < b.length; ) {
    if (b[i] !== 0xff) return [0, 0];
    const marker = b[i + 1]!;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  return [0, 0];
}

function svgSize(text: string): [number, number] {
  const attr = (n: string) => Number(new RegExp(`<svg[^>]*\\s${n}="([\\d.]+)(px)?"`).exec(text)?.[1] ?? 0);
  const vb = /viewBox="[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)"/.exec(text);
  return [attr('width') || Number(vb?.[1] ?? 300), attr('height') || Number(vb?.[2] ?? 150)];
}

/** The image, or null when it is remote or missing (`pnpm output:check` reports missing ones). */
export function loadImage(src: string, dir: string): Img | null {
  if (isExternal(src)) return null;
  const file = imagePath(src, dir);
  if (!existsSync(file)) return null;
  const data = readFileSync(file);
  if (data.subarray(1, 4).toString('latin1') === 'PNG') return { data, type: 'png', mime: 'image/png', width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  if (data[0] === 0xff && data[1] === 0xd8) {
    const [width, height] = jpegSize(data);
    return { data, type: 'jpg', mime: 'image/jpeg', width, height };
  }
  if (data.subarray(0, 3).toString('latin1') === 'GIF') return { data, type: 'gif', mime: 'image/gif', width: data.readUInt16LE(6), height: data.readUInt16LE(8) };
  if (/<svg[\s>]/.test(data.subarray(0, 4096).toString('utf8'))) {
    const [width, height] = svgSize(data.toString('utf8'));
    return { data, type: 'svg', mime: 'image/svg+xml', width, height };
  }
  return null;
}

/** Scaled to fit a box, never enlarged. */
export function fit(w: number, h: number, maxW: number, maxH: number): { width: number; height: number } {
  const s = Math.min(1, maxW / (w || 1), maxH / (h || 1));
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
}
