// Renders the README images: node .github/readme/src/render.mjs [name...]
import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const dir = path.dirname(fileURLToPath(import.meta.url));
const all = ['hero', 'journey', 'cases', 'console'];
const names = process.argv.slice(2).length ? process.argv.slice(2) : all;
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 1100, height: 1200 } });
for (const n of names) for (const theme of ['light', 'dark']) {
  await page.goto(pathToFileURL(path.join(dir, `${n}.html`)).href + `?${theme}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const out = path.join(dir, '..', `${n}-${theme}.png`);
  await page.locator('#art').screenshot({ path: out, omitBackground: true });
  console.log('wrote', path.relative(process.cwd(), out));
}
await browser.close();
