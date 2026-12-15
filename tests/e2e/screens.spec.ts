// The 17 screens of the canvas presets plus the agent trace, at 390 and 1440, into tests/e2e/screens/app/;
// the reference renders of ref/prototype/screens/ into screens/ref/; one side-by-side sheet per pair in
// screens/compare/ and screens/compare.html to read them together. [ASM §Crit-MVP] [ASM §Crit-SD]
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { approve, call, open, prepare, reset, SCREENS_DIR, snap, waitStatus, type Role } from './helpers.ts';

const REF_DIR = resolve(import.meta.dirname, '../../ref/prototype/screens');
const WIDTHS = [{ w: 390, h: 844, ref: '-mobile' }, { w: 1440, h: 900, ref: '' }] as const;
const IDS = ['KH-Welcome', 'KH-Connect', 'KH-Check', 'KH-Analyzing', 'KH-Home', 'KH-Cash', 'KH-Wait', 'KH-Offer', 'KH-Docs',
  'KH-NoLoan', 'KH-NoLoanPlan', 'KH-Ask', 'RM-Queue', 'RM-Review', 'OPS-Params', 'OPS-Tests', 'OPS-Log'] as const;

test.describe.configure({ mode: 'serial' });

/** One screen at both widths, once `ready` is on screen (and after `act`, if any). */
async function shoot(page: Page, id: string, path: string, role: Role, caseId: string, ready: string | RegExp, act?: () => Promise<void>) {
  for (const { w, h } of WIDTHS) {
    await page.setViewportSize({ width: w, height: h });
    await open(page, path, role, caseId);
    await expect(page.getByText(ready).first()).toBeVisible();
    await act?.();
    await settle(page);
    await fitHeight(page, w, h);
    await expect(page.getByText(ready).first()).toBeVisible(); // a resize can remount the screen and refetch
    await settle(page);
    await snap(page, `app/${id}-${w}`, false); // the viewport already holds the whole screen
  }
}

/** No request for half a second (at most 4 s: the analyzing screen polls on). */
async function settle(page: Page) {
  let last = Date.now();
  const end = last + 4000;
  const bump = () => (last = Date.now());
  page.on('request', bump).on('requestfinished', bump);
  while (Date.now() - last < 500 && Date.now() < end) await page.waitForTimeout(100);
  page.off('request', bump).off('requestfinished', bump);
}

/** The app scrolls inside its shell, so a full-page shot stops at the viewport (and its resize can remount
 *  the screen): grow the viewport to the content instead. */
async function fitHeight(page: Page, width: number, height: number) {
  const hidden = await page.evaluate(() => Math.max(document.documentElement.scrollHeight - innerHeight, ...[...document.querySelectorAll('*')]
    .map((e) => (/(auto|scroll)/.test(getComputedStyle(e).overflowY) ? e.scrollHeight - e.clientHeight : 0))));
  if (hidden > 0) await page.setViewportSize({ width, height: height + hidden });
}

/** The analyzing screen mid-run: /cases and /runs answered as if step 5 of 10 were running. */
async function freezeRun(page: Page, caseId: string) {
  await page.route('**/api/v1/cases', async (route) => {
    const res = await route.fetch();
    const json = await res.json();
    for (const c of json.cases) if (c.case_id === caseId) Object.assign(c, { status: 'running', runId: 'r-frozen' });
    await route.fulfill({ response: res, json });
  });
  const names = ['consent', 'analyze', 'forecast', 'eligibility', 'feasibility', 'rank', 'gate', 'scope', 'recommend', 'review'];
  const steps = names.map((name, i) => ({ step: i + 1, name, ms: 0, inputSummary: '', outputSummary: '', status: i < 4 ? 'done' : i === 4 ? 'running' : 'pending' }));
  await page.route('**/api/v1/runs/r-frozen*', (route) => route.fulfill({ json: { runId: 'r-frozen', caseId, status: 'running', currentStep: 5, steps } }));
}

test('reference renders of the canvas', async ({ page }) => {
  for (const id of IDS) {
    for (const { w, h, ref } of WIDTHS) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(pathToFileURL(join(REF_DIR, `${id}${ref}.html`)).href);
      await page.waitForLoadState('networkidle');
      await snap(page, `ref/${id}-${w}`);
    }
  }
});

test('customer and RM screens on SME0009, the agent trace', async ({ page, request }) => {
  await reset(request);
  await shoot(page, 'KH-Welcome', '/app/welcome', 'owner', 'SME0009', 'Bắt đầu');
  await shoot(page, 'KH-Connect', '/app/connect', 'owner', 'SME0009', 'Đồng ý và kết nối');
  await call(request, 'owner', 'POST', '/cases/SME0009/consent', { scopes: { cic: true, acct: true, inv: true } });
  await shoot(page, 'KH-Check', '/app/check', 'accountant', 'SME0009', 'Số liệu đúng, phân tích ngay');
  await freezeRun(page, 'SME0009');
  await shoot(page, 'KH-Analyzing', '/app/analyzing', 'accountant', 'SME0009', 'Bizziz đang đọc dòng tiền 26 tuần tới');
  await page.unrouteAll();
  await call(request, 'accountant', 'POST', '/cases/SME0009/runs', {});
  await waitStatus(request, 'SME0009', 'pending');
  await shoot(page, 'KH-Home', '/app/home', 'owner', 'SME0009', 'Có thể thiếu tiền từ tuần 24/12');
  await shoot(page, 'KH-Cash', '/app/cash', 'owner', 'SME0009', 'Mức nên giữ là gì?');
  await shoot(page, 'KH-Wait', '/app/plan', 'owner', 'SME0009', 'Chuyên viên VPBank đang xem lại lời tư vấn');
  await shoot(page, 'RM-Queue', '/console/queue', 'rm', 'SME0009', 'Hồ sơ tư vấn chờ duyệt');
  await shoot(page, 'RM-Review', '/console/case', 'rm', 'SME0009', 'Quyết định của chuyên viên');
  await approve(request, 'SME0009');
  await shoot(page, 'KH-Offer', '/app/plan', 'owner', 'SME0009', 'Số tiền đề xuất');
  await shoot(page, 'KH-Docs', '/app/docs', 'owner', 'SME0009', /^Đã có 3\/7$/);
  await shoot(page, 'KH-Ask', '/app/ask', 'owner', 'SME0009', 'Gợi ý câu hỏi', async () => {
    // The chat is kept for the tab (sessionStorage, per run since P12 finding 25): asked at the first width,
    // restored at the second.
    const kept = () => Object.keys(sessionStorage).some((k) => k.startsWith('biz.ask.SME0009.owner.') && k.endsWith('.approved'));
    if (await page.evaluate(kept)) {
      return void (await expect(page.getByText('Số đã dùng')).toHaveCount(2));
    }
    for (const [i, q] of ['Công ty có thiếu tiền không?', 'Vì sao chọn phương án này?'].entries()) {
      await page.getByRole('button', { name: q }).last().click();
      await expect(page.getByText('Số đã dùng')).toHaveCount(i + 1);
    }
  });
  await shoot(page, 'Trace', '/console/trace', 'ops', 'SME0009', '10/10');
});

test('no-loan screens on SME0007, operations', async ({ page, request }) => {
  await reset(request, 'SME0007');
  await prepare(request, 'SME0007');
  await approve(request, 'SME0007');
  await shoot(page, 'KH-NoLoan', '/app/plan', 'owner', 'SME0007', 'Chưa nên vay lúc này');
  await shoot(page, 'KH-NoLoanPlan', '/app/docs', 'owner', 'SME0007', 'Xoay tiền không cần vay');
  await shoot(page, 'OPS-Params', '/console/params', 'ops', 'SME0009', 'Ảnh hưởng lên 7 hồ sơ mẫu');
  await shoot(page, 'OPS-Tests', '/console/tests', 'ops', 'SME0009', '§7-S1');
  await shoot(page, 'OPS-Log', '/console/log', 'ops', 'SME0009', 'Duyệt lời tư vấn');
});

test('side-by-side sheets: app left, reference right', async ({ page }) => {
  const pair = (id: string, w: number) => `<section id="${id}-${w}"><h2>${id} · ${w}</h2><div class="row">` +
    ['app', 'ref'].map((d) => `<figure><figcaption>${d}</figcaption><img src="${d}/${id}-${w}.png"></figure>`).join('') + '</div></section>';
  const sheets = [...IDS, 'Trace'].flatMap((id) => WIDTHS.map(({ w }) => ({ id, w })));
  const css = 'body{font:14px sans-serif;margin:16px}.row{display:flex;gap:16px;align-items:flex-start}figure{margin:0;width:720px;max-height:2600px;overflow:hidden;border:1px solid #ccc}img{width:100%}';
  const file = join(SCREENS_DIR, 'compare.html');
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style>${sheets.map((s) => pair(s.id, s.w)).join('')}`);
  await page.setViewportSize({ width: 1500, height: 900 });
  await page.goto(pathToFileURL(file).href);
  await page.waitForLoadState('load');
  for (const { id, w } of sheets) await page.locator(`[id="${id}-${w}"]`).screenshot({ path: join(SCREENS_DIR, 'compare', `${id}-${w}.png`) });
});
