// S3 · SME0007: no critical payment date, long losses → not a loan, a cash plan instead. [ASM §7-S3] [ASM §2-Q4]
import { expect, test } from '@playwright/test';
import { call, expectNoAdvice, onboard, open, reset, rmApprove, scanCustomer } from './helpers.ts';

const ID = 'SME0007';

test.beforeEach(async ({ request }) => reset(request));

test('S3 SME0007: shortfall without a critical date, RM approves "no loan", owner gets the cash plan', async ({ page, request }) => {
  await onboard(page, ID);

  await open(page, '/app/home', 'owner', ID);
  await expect(page.getByText(/Có thể thiếu tiền từ tuần/)).toBeVisible();
  await expect(page.getByText(/Khoản chi lớn/)).toHaveCount(0); // no critical payment date in the data
  await expectNoAdvice(page, ['Chưa nên vay lúc này', 'Xoay tiền không cần vay'], ['Chưa nên vay']);

  const rm = await call(request, 'rm', 'GET', `/cases/${ID}/dossier`);
  expect(rm.json.type).toBe('no_borrow');
  expect(rm.json.top).toBeNull();
  expect(rm.json.ranking.length).toBeGreaterThan(0); // eligible products are still shown to the RM
  await rmApprove(page, ID, 'Không nên vay lúc này');

  // Owner: "Chưa nên vay", the reasons said gently, then the step-by-step plan
  await open(page, '/app/plan', 'owner', ID);
  await expect(page.getByText('Chưa nên vay lúc này')).toBeVisible();
  await expect(page.getByText('Bán hàng đang lỗ sau chi phí')).toBeVisible();
  await scanCustomer(page);
  await page.getByRole('link', { name: 'Xem kế hoạch từng bước' }).click();
  await expect(page.getByText('Xoay tiền không cần vay').first()).toBeVisible();
  const done = page.getByText(/^Đã làm \d+\/\d+$/).first();
  await expect(done).toHaveText(/^Đã làm 0\//);
  await page.getByRole('button', { name: 'Đánh dấu đã làm' }).first().click();
  await expect(done).toHaveText(/^Đã làm 1\//);
  await scanCustomer(page);
});
