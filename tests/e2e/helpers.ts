// Shared steps for the e2e tests: the API as each role, the customer and console screens by URL,
// the text scan of customer screens [ASM §6.4-P2] and screenshots.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, type APIRequestContext, type Page } from '@playwright/test';

export type Role = 'owner' | 'accountant' | 'rm' | 'ops';
export const API = 'http://localhost:8827/api/v1';
export const BROKEN_API = 'http://localhost:8828/api/v1'; // LLM "live" on a closed port: every call fails
export const DISCLAIMER = 'Đây là tư vấn, chưa phải quyết định cấp tín dụng.';
export const SCREENS_DIR = join(import.meta.dirname, 'screens');

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** One /api/v1 call as a role. */
export async function call(request: APIRequestContext, role: Role, method: string, path: string, body?: unknown, base = API) {
  const res = await request.fetch(base + path, { method, headers: { 'X-Role': role }, ...(body === undefined ? {} : { data: body }) });
  return { status: res.status(), json: (await res.json().catch(() => null)) as Json };
}

/** The demo bar's "Đặt lại": every case (or one) starts over. Waits while a run is still going. */
export async function reset(request: APIRequestContext, caseId?: string, base = API) {
  await expect.poll(async () => (await call(request, 'ops', 'POST', '/demo/reset', caseId ? { caseId } : {}, base)).status).toBe(200);
}

export async function caseItem(request: APIRequestContext, caseId: string, role: Role = 'rm', base = API) {
  const { json } = await call(request, role, 'GET', '/cases', undefined, base);
  return (json.cases as Json[]).find((c) => c.case_id === caseId);
}

export async function waitStatus(request: APIRequestContext, caseId: string, status: string, base = API) {
  await expect.poll(async () => (await caseItem(request, caseId, 'rm', base))?.status, { timeout: 30_000 }).toBe(status);
}

/** Consent, accountant run, wait for the RM queue: the API path the screens take. Returns the run id. */
export async function prepare(request: APIRequestContext, caseId: string, opts: { submitDate?: string; base?: string } = {}) {
  const base = opts.base ?? API;
  expect((await call(request, 'owner', 'POST', `/cases/${caseId}/consent`, { scopes: { cic: true, acct: true, inv: true } }, base)).status).toBe(200);
  const run = await call(request, 'accountant', 'POST', `/cases/${caseId}/runs`, opts.submitDate ? { submitDate: opts.submitDate } : {}, base);
  expect(run.status).toBe(200);
  await waitStatus(request, caseId, 'pending', base);
  return run.json.runId as string;
}

/** The RM approves the run it read. Returns the RM's dossier. */
export async function approve(request: APIRequestContext, caseId: string, base = API) {
  const d = await call(request, 'rm', 'GET', `/cases/${caseId}/dossier`, undefined, base);
  expect((await call(request, 'rm', 'POST', `/cases/${caseId}/review`, { action: 'approve', runId: d.json.runId }, base)).status).toBe(200);
  return d.json;
}

/** A screen of the app for a role and case, demo bar hidden so only the app is on screen. */
export async function open(page: Page, path: string, role: Role, caseId: string, frame: 'web' | 'phone' = 'web') {
  await page.goto(`${path}?role=${role}&case=${caseId}&frame=${frame}&demo=0`);
}

// [ASM §6.4-P2] No internal code and no wording that implies a loan on a customer screen.
const FORBIDDEN: [string, RegExp][] = [
  ['case id', /SME\d{4}/],
  ['week code', /(^|[^\p{L}\p{N}])T\d{1,2}(?![\p{L}\p{N}])/mu],
  ['section sign', /§/],
  ['"phê duyệt"', /phê duyệt/iu],
  ['"được vay"', /được vay/iu],
  ['"giải ngân"', /giải ngân/iu],
];

/** Scans the customer screen now shown; the disclaimer must be there. Returns the text. */
export async function scanCustomer(page: Page): Promise<string> {
  await expect(page.getByText(DISCLAIMER).first()).toBeVisible();
  const text = await page.locator('body').innerText();
  for (const [what, re] of FORBIDDEN) expect(text.match(re)?.[0], `${what} on ${page.url()}`).toBeUndefined();
  return text;
}

/** None of these advice words is on screen (whole lines for short labels like "Nên vay"). */
export async function expectNoAdvice(page: Page, words: string[], lines: string[] = []) {
  const text = await scanCustomer(page);
  for (const w of words) expect(text, `"${w}" before approval on ${page.url()}`).not.toContain(w);
  const all = text.split('\n').map((l) => l.trim());
  for (const l of lines) expect(all, `"${l}" before approval on ${page.url()}`).not.toContain(l);
}

/** Owner consents, accountant checks and runs, both screens followed to Tổng quan. All in the UI. */
export async function onboard(page: Page, caseId: string, submitDate?: string) {
  await open(page, '/app/welcome', 'owner', caseId);
  await scanCustomer(page);
  await page.getByRole('link', { name: 'Bắt đầu' }).click();
  await expect(page.getByText('Cho Bizziz xem dòng tiền của doanh nghiệp')).toBeVisible();
  await scanCustomer(page);
  await page.getByRole('button', { name: 'Đồng ý và kết nối' }).click();
  await expect(page.getByText('Kế toán kiểm số liệu')).toBeVisible(); // the owner waits for the accountant
  await scanCustomer(page);

  await open(page, '/app/check', 'accountant', caseId);
  await expect(page.getByRole('button', { name: 'Số liệu đúng, phân tích ngay' })).toBeVisible();
  if (submitDate) {
    await page.getByRole('combobox', { name: /Khi nào/ }).fill(submitDate);
    await page.keyboard.press('Enter');
    await expect(page.getByText(`Bizziz tính ngày tiền về từ ${submitDate}.`)).toBeVisible();
  }
  await scanCustomer(page);
  const analyzing = page.waitForURL(/\/app\/analyzing/);
  await page.getByRole('button', { name: 'Số liệu đúng, phân tích ngay' }).click();
  await analyzing;
  await page.waitForURL(/\/app\/home/, { timeout: 30_000 });
  await scanCustomer(page);
}

/** The RM opens the case from the queue, sees the headline, approves. */
export async function rmApprove(page: Page, caseId: string, headline: string | RegExp) {
  await open(page, '/console/queue', 'rm', caseId);
  const row = page.getByRole('row', { name: new RegExp(caseId) });
  await expect(row).toContainText('Chờ RM duyệt');
  await row.getByRole('button', { name: 'Mở' }).click();
  await expect(page.getByText(headline).first()).toBeVisible();
  await page.getByRole('button', { name: 'Duyệt lời tư vấn' }).click();
  await expect(page.getByText('Đã duyệt. Khách đang thấy phương án và giấy tờ.')).toBeVisible();
}

/** Screenshot into tests/e2e/screens/ (gitignored); name may hold a subfolder. */
export async function snap(page: Page, name: string, fullPage = true) {
  const path = join(SCREENS_DIR, `${name}.png`);
  mkdirSync(dirname(path), { recursive: true });
  await page.screenshot({ path, fullPage });
}
