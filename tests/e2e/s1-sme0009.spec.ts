// S1 · SME0009: about to run short, several ways to borrow. Owner → accountant → RM → owner. [ASM §7-S1]
import { expect, test } from '@playwright/test';
import { call, expectNoAdvice, onboard, open, reset, rmApprove, scanCustomer } from './helpers.ts';

const ID = 'SME0009';
const PRODUCT = 'Vay vốn lưu động ngắn hạn có bảo đảm'; // P-MB-WC, MB
const ADVICE = [PRODUCT, 'Số tiền đề xuất', 'Vay vốn lưu động tuần hoàn'];
const ADVICE_LINES = ['Nên vay', 'MB'];

test.beforeEach(async ({ request }) => reset(request));

test('S1 SME0009: shortfall, RM approves, owner sees P-MB-WC 5,31 tỷ and the documents', async ({ page, request }) => {
  await onboard(page, ID);

  // Tổng quan before approval: the shortfall (health), no advice [ASM §2-Q1] [ASM §6.4-P1]
  await open(page, '/app/home', 'owner', ID);
  await expect(page.getByText('Có thể thiếu tiền từ tuần 24/12')).toBeVisible();
  await expect(page.getByText('−4,96 tỷ').first()).toBeVisible();
  await expectNoAdvice(page, ADVICE, ADVICE_LINES);
  for (const screen of ['cash', 'plan', 'docs', 'ask']) {
    await open(page, `/app/${screen}`, 'owner', ID);
    await page.waitForLoadState('networkidle');
    await expectNoAdvice(page, ADVICE, ADVICE_LINES);
  }
  await expect(page).toHaveURL(/\/app\/ask/);
  expect((await call(request, 'owner', 'GET', `/cases/${ID}/dossier`)).status).toBe(423);

  // RM: queue → review → approve the advice (not a loan) [ASM §6.4-P1]
  await rmApprove(page, ID, `Vay 5,31 tỷ qua ${PRODUCT}`);

  // Owner after approval: the offer [ASM §2-Q3]
  await open(page, '/app/plan', 'owner', ID);
  await expect(page.getByText('Nên vay', { exact: true })).toBeVisible();
  await expect(page.getByText(PRODUCT).first()).toBeVisible();
  await expect(page.getByText('MB', { exact: true })).toBeVisible();
  await expect(page.getByText('Phủ 100% số tiền cần (5,31 tỷ)')).toBeVisible();
  await expect(page.getByText('Nộp hồ sơ trước 15/12/2026 để tiền về trước khoản chi lớn 25/12/2026.')).toBeVisible();
  // Illustrative rate, labelled as such ("lãi suất chưa có dữ liệu" công khai)
  await expect(page.getByText('Lãi suất minh họa: 10,4%/năm, cần ngân hàng xác nhận.')).toBeVisible();
  await expect(page.getByText('So với gói của VPBank')).toBeVisible();
  await scanCustomer(page);

  // Documents [ASM §2-Q5]
  await page.getByRole('link', { name: 'Chuẩn bị giấy tờ · còn thiếu 4' }).click();
  await expect(page.getByText('Giấy tờ cần chuẩn bị').first()).toBeVisible();
  await expect(page.getByText('Đã có 3/7').first()).toBeVisible();
  await page.getByRole('button', { name: 'Đã có rồi' }).first().click();
  await expect(page.getByText('Đã có 4/7').first()).toBeVisible();
  await expect(page.getByText('Số tiền: 5,31 tỷ (cần 5,31 tỷ)')).toBeVisible();
  await scanCustomer(page);

  // The accountant sees the same advice; Ask Bizziz opens the advice questions
  await open(page, '/app/ask', 'accountant', ID);
  await page.getByRole('button', { name: 'Vì sao chọn phương án này?' }).click();
  await expect(page.getByText('Số đã dùng').first()).toBeVisible();
  await scanCustomer(page);
});
