// Edge cases of the guards [ASM §6.4] [ASM §Crit-Penalty]: the RM returns a case, the owner asks for the
// advice too early, one case's data never reaches another, a failing LLM falls back to code-written text.
import { expect, test } from '@playwright/test';
import { approve, BROKEN_API, call, caseItem, open, prepare, reset, scanCustomer, waitStatus } from './helpers.ts';

test.beforeEach(async ({ request }) => reset(request));

test('RM returns a case: reason required, Bizziz reruns, the case waits for the RM again', async ({ page, request }) => {
  const first = await prepare(request, 'SME0009');
  await open(page, '/console/case', 'rm', 'SME0009');
  await page.getByRole('button', { name: 'Trả lại cho Bizziz' }).click();
  await page.getByRole('button', { name: 'Xác nhận trả lại' }).click();
  await expect(page.getByText('Cần ghi lý do trước khi trả lại.').first()).toBeVisible(); // blocked in the client
  const empty = await call(request, 'rm', 'POST', '/cases/SME0009/review', { action: 'return', reason: '  ' });
  expect([empty.status, empty.json.error.code]).toEqual([422, 'REASON_REQUIRED']); // and on the server
  await page.getByRole('textbox', { name: /Lý do trả lại/ }).fill('Xin kiểm lại nguồn trả nợ');
  await page.getByRole('button', { name: 'Xác nhận trả lại' }).click();

  await waitStatus(request, 'SME0009', 'pending'); // returned → running → pending [ASM §6.4-P1]
  const rerun = (await caseItem(request, 'SME0009'))?.runId;
  expect(rerun).toBeTruthy();
  expect(rerun).not.toBe(first);
  const stale = await call(request, 'rm', 'POST', '/cases/SME0009/review', { action: 'approve', runId: first });
  expect([stale.status, stale.json.error.code]).toEqual([409, 'INVALID_STATE']); // the RM must read the new run
  const audit = (await call(request, 'rm', 'GET', '/audit?caseId=SME0009')).json.events.map((e: { action: string }) => e.action);
  expect(audit).toContain('Trả lại: Xin kiểm lại nguồn trả nợ');
  expect(audit.some((a: string) => a.startsWith('Chạy lại theo lý do chuyên viên trả lại'))).toBe(true);

  await open(page, '/console/queue', 'rm', 'SME0009');
  await expect(page.getByRole('row', { name: /SME0009/ })).toContainText('Chờ RM duyệt');
  await open(page, '/app/plan', 'owner', 'SME0009');
  await expect(page.getByText('Chuyên viên VPBank đang xem lại lời tư vấn')).toBeVisible();
  await scanCustomer(page);
});

test('owner asks for the advice before approval: 423 AWAITING_RM and the wait screen', async ({ page, request }) => {
  await prepare(request, 'SME1091');
  for (const role of ['owner', 'accountant'] as const) {
    const r = await call(request, role, 'GET', '/cases/SME1091/dossier');
    expect([r.status, r.json.error.code]).toEqual([423, 'AWAITING_RM']); // [ASM §6.4-P1]
  }
  expect((await call(request, 'rm', 'GET', '/cases/SME1091/dossier')).status).toBe(200);
  const asked = await call(request, 'owner', 'POST', '/cases/SME1091/ask', { question: 'Vì sao chọn phương án này?' });
  expect(asked.status).toBe(200);
  expect(asked.json.answer).not.toMatch(/Bao thanh toán|P-VPB-FACT|4,04 tỷ/);

  await open(page, '/app/plan', 'owner', 'SME1091');
  await expect(page.getByText('Chuyên viên VPBank đang xem lại lời tư vấn')).toBeVisible();
  await scanCustomer(page);
  await open(page, '/app/docs', 'owner', 'SME1091');
  await expect(page).toHaveURL(/\/app\/plan/); // documents follow the advice
  await open(page, '/app/ask', 'owner', 'SME1091');
  await page.getByRole('button', { name: 'Vì sao chọn phương án này?' }).click();
  await expect(page.getByText(/^Câu này mở sau khi chuyên viên VPBank/).first()).toBeVisible();
  await scanCustomer(page);
});

test("one case's data never reaches another case's requests", async ({ request }) => {
  const run9 = await prepare(request, 'SME0009');
  await prepare(request, 'SME1136');
  // A run read is scoped to its case; the SME side must name the case [ASM §Crit-Penalty]
  expect((await call(request, 'owner', 'GET', `/runs/${run9}?caseId=SME1136`)).status).toBe(404);
  expect((await call(request, 'owner', 'GET', `/runs/${run9}`)).status).toBeGreaterThanOrEqual(400);
  expect((await call(request, 'owner', 'GET', `/runs/${run9}/trace`)).status).toBe(403);
  // Steps 6–9 name the recommendation: the RM sees them, the owner does not before approval
  const ownerRun = JSON.stringify((await call(request, 'owner', 'GET', `/runs/${run9}?caseId=SME0009`)).json.steps);
  const rmRun = JSON.stringify((await call(request, 'rm', 'GET', `/runs/${run9}?caseId=SME0009`)).json.steps);
  expect(rmRun).toContain('P-MB-WC');
  expect(ownerRun).not.toContain('P-MB-WC');
  // Each case's figures carry only its own id; a case without consent gives nothing
  const h9 = JSON.stringify((await call(request, 'owner', 'GET', '/cases/SME0009/health')).json);
  const h36 = JSON.stringify((await call(request, 'owner', 'GET', '/cases/SME1136/health')).json);
  expect(h9).not.toContain('SME1136');
  expect(h36).not.toContain('SME0009');
  const noConsent = await call(request, 'owner', 'GET', '/cases/SME1091/health');
  expect([noConsent.status, noConsent.json.error.code]).toEqual([403, 'CONSENT_REQUIRED']);
  // GET /cases: no advice fields for the SME side before approval; the RM sees them
  for (const role of ['owner', 'accountant'] as const) {
    for (const id of ['SME0009', 'SME1136']) expect(await caseItem(request, id, role)).toMatchObject({ type: null, need: null });
  }
  expect((await caseItem(request, 'SME0009', 'rm'))?.type).toBe('borrow');
});

test('LLM down: the run, the dossier and Ask Bizziz fall back to code-written sentences', async ({ request }) => {
  await reset(request, undefined, BROKEN_API);
  const runId = await prepare(request, 'SME0009', { base: BROKEN_API });
  const trace = (await call(request, 'ops', 'GET', `/runs/${runId}/trace`, undefined, BROKEN_API)).json;
  expect(trace.status).toBe('done');
  expect(trace.llmCalls.length).toBeGreaterThanOrEqual(2);
  for (const c of trace.llmCalls) expect([c.mode, c.usedTemplate, !!c.error]).toEqual(['live', true, true]);
  const health = (await call(request, 'owner', 'GET', '/cases/SME0009/health', undefined, BROKEN_API)).json;
  expect(health.explanation?.sentences.length).toBeGreaterThanOrEqual(2);
  const dossier = await approve(request, 'SME0009', BROKEN_API);
  expect([dossier.top.id, !!dossier.draft]).toEqual(['P-MB-WC', true]);
  const asked = await call(request, 'owner', 'POST', '/cases/SME0009/ask', { question: 'Công ty có thiếu tiền không?' }, BROKEN_API);
  expect([asked.status, asked.json.fallback]).toEqual([200, true]);
  expect(asked.json.answer).toContain('5,31 tỷ');
});
