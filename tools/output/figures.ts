// `pnpm output:figures`: each docs/output/assets/figures/<name>.html becomes <name>.png beside it, a picture of its
// #figure box at 3×. The pages are plain HTML and CSS (figures.css, connectors.js for swimlane arrows), so a figure's
// words can be edited like any text and printed again; the Markdown points at the .png.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

export const FIGURES_DIR = join('assets', 'figures');

/** The figures to print: every .html in assets/figures, or those whose name contains one of `wanted`. */
export function figurePages(dir: string, wanted: string[] = []): string[] {
  const d = join(dir, FIGURES_DIR);
  if (!existsSync(d)) return [];
  return readdirSync(d)
    .filter((f) => f.endsWith('.html') && (!wanted.length || wanted.some((w) => f.includes(w))))
    .sort()
    .map((f) => join(d, f));
}

/** Prints each page to the .png of the same name; returns the files written. */
export async function printFigures(pages: string[]): Promise<string[]> {
  const browser = await chromium.launch().catch((e: Error) => {
    throw new Error(`${e.message.split('\n')[0]}\nCài trình duyệt một lần: npx playwright install chromium`);
  });
  const written: string[] = [];
  try {
    const ctx = await browser.newContext({ deviceScaleFactor: 3, viewport: { width: 1700, height: 1200 } });
    for (const file of pages) {
      const page = await ctx.newPage();
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
      await page.evaluate('document.fonts.ready');
      const linked = await page.evaluate('!!document.querySelector("script[src$=\'connectors.js\']")');
      if (linked) await page.waitForFunction('window.FIGURE_READY === true', undefined, { timeout: 5000 }).catch(() => undefined);
      if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
      const out = file.replace(/\.html$/, '.png');
      await page.locator('#figure').screenshot({ path: out, type: 'png' });
      written.push(out);
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return written;
}
