// One Playwright Chromium per run: draws ```mermaid blocks (SVG, and PNG at 2×) and prints HTML to PDF.
// Mermaid is loaded from node_modules, never a CDN. Diagrams are cached by content hash in _export/.cache.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { type Browser, type BrowserContext, chromium } from '@playwright/test';
import { FIT_SLIDES } from './html.ts';
import type { Diagram } from './images.ts';
import { BORDER, BRAND, CODE_FILL, FONT, HEADER_FILL, MUTED, TEXT } from './theme.ts';

const require = createRequire(import.meta.url);
const MERMAID = require.resolve('mermaid/dist/mermaid.min.js');
const VERSION = `${(require('mermaid/package.json') as { version: string }).version}/3`; // bump the /n when CONFIG changes

const CONFIG = {
  startOnLoad: false,
  securityLevel: 'strict',
  theme: 'base',
  fontFamily: FONT,
  htmlLabels: false, // plain SVG text: the .svg opens anywhere, and PowerPoint/Word get a faithful PNG
  flowchart: { htmlLabels: false, useMaxWidth: false },
  // Compact rows and no repeated actor row at the bottom, so a sequence diagram fits one landscape page.
  sequence: { useMaxWidth: false, mirrorActors: false, messageMargin: 24, boxMargin: 8, noteMargin: 8, actorMargin: 30, width: 130 },
  themeVariables: {
    fontFamily: FONT,
    fontSize: '15px',
    primaryColor: `#${HEADER_FILL}`,
    primaryBorderColor: `#${BRAND}`,
    primaryTextColor: `#${TEXT}`,
    lineColor: `#${MUTED}`,
    secondaryColor: '#FBF0D6',
    tertiaryColor: `#${CODE_FILL}`,
    noteBkgColor: '#FBF0D6',
    noteBorderColor: '#F4BF4F',
    actorBorder: `#${BRAND}`,
    actorBkg: `#${HEADER_FILL}`,
    clusterBorder: `#${BORDER}`,
  },
};

// Runs in the page: draws one diagram into #c and returns standalone SVG with its natural size.
const RENDER = `async ({ id, code }) => {
  const c = document.getElementById('c');
  try {
    const { svg } = await mermaid.render(id, code);
    c.innerHTML = svg;
    const el = c.querySelector('svg');
    const vb = el.viewBox && el.viewBox.baseVal;
    const box = vb && vb.width ? vb : el.getBBox();
    const width = Math.ceil(box.width), height = Math.ceil(box.height);
    el.setAttribute('width', String(width));
    el.setAttribute('height', String(height));
    el.style.removeProperty('max-width');
    return { svg: new XMLSerializer().serializeToString(el), width, height };
  } catch (e) {
    document.getElementById('d' + id)?.remove();
    c.innerHTML = '';
    return { error: String((e && e.message) || e).split('\\n')[0] };
  }
}`;

/** Chromium header and footer templates (inline styles, images as data: URLs) and the page margins they need. */
export type A4Frame = { header: string; footer: string; top: string; bottom: string };

const FOOTER = `<div style="width:100%;font-family:${FONT};font-size:8px;color:#${MUTED};text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>`;

export class Printer {
  private browser?: Browser;
  private ctx?: BrowserContext;
  private diagramPage?: import('@playwright/test').Page;

  constructor(private cacheDir: string) {}

  private async context(): Promise<BrowserContext> {
    if (!this.ctx) {
      this.browser = await chromium.launch().catch((e: Error) => {
        throw new Error(`${e.message.split('\n')[0]}\nCài trình duyệt một lần: npx playwright install chromium`);
      });
      this.ctx = await this.browser.newContext({ deviceScaleFactor: 2 });
    }
    return this.ctx;
  }

  /** SVG + PNG of a mermaid block, from the cache when drawn before. */
  async diagram(code: string): Promise<Diagram> {
    const key = createHash('sha256').update(`${VERSION}\n${code}`).digest('hex').slice(0, 16);
    const base = join(this.cacheDir, key);
    if (existsSync(`${base}.json`) && existsSync(`${base}.png`)) {
      const meta = JSON.parse(readFileSync(`${base}.json`, 'utf8')) as { width: number; height: number };
      return { ...meta, svg: readFileSync(`${base}.svg`, 'utf8'), png: readFileSync(`${base}.png`) };
    }
    if (!this.diagramPage) {
      this.diagramPage = await (await this.context()).newPage();
      await this.diagramPage.setContent('<!doctype html><body style="margin:0;background:#fff"><div id="c" style="display:inline-block;padding:16px;background:#fff"></div></body>');
      await this.diagramPage.addScriptTag({ path: MERMAID });
      await this.diagramPage.evaluate(`mermaid.initialize(${JSON.stringify(CONFIG)})`);
    }
    const page = this.diagramPage;
    const r = (await page.evaluate(`(${RENDER})(${JSON.stringify({ id: `m${key}`, code })})`)) as { svg: string; width: number; height: number } | { error: string };
    if ('error' in r) return r;
    await page.setViewportSize({ width: r.width + 64, height: r.height + 64 });
    const png = await page.locator('#c').screenshot({ type: 'png' });
    mkdirSync(this.cacheDir, { recursive: true });
    writeFileSync(`${base}.svg`, r.svg);
    writeFileSync(`${base}.png`, png);
    writeFileSync(`${base}.json`, JSON.stringify({ width: r.width, height: r.height }));
    return { ...r, png };
  }

  /** Prints a page of html.ts to PDF: A4 with page numbers, or 1280×720 slides. `a4` replaces the A4 header and footer.
   * An `@page` size in the page's CSS wins over A4, so a named page (`@page wide`) can turn landscape. */
  async pdf(html: string, file: string, slides: boolean, a4?: A4Frame): Promise<void> {
    const page = await (await this.context()).newPage();
    try {
      if (slides) await page.setViewportSize({ width: 1280, height: 720 });
      await page.setContent(html, { waitUntil: 'load' });
      await page.evaluate('document.fonts.ready');
      if (slides) {
        await page.evaluate(FIT_SLIDES);
        await page.pdf({ path: file, width: '1280px', height: '720px', printBackground: true, preferCSSPageSize: true });
      } else
        await page.pdf({
          path: file,
          format: 'A4',
          printBackground: true,
          preferCSSPageSize: true,
          margin: { top: a4?.top ?? '16mm', bottom: a4?.bottom ?? '18mm', left: '16mm', right: '16mm' },
          displayHeaderFooter: true,
          headerTemplate: a4?.header ?? '<span></span>',
          footerTemplate: a4?.footer ?? FOOTER,
        });
    } finally {
      await page.close();
    }
  }

  async close(): Promise<void> {
    await this.browser?.close();
  }
}
