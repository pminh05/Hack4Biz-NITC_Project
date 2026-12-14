// S2 · SME1091: VPBank-only case; the first option is VPBank factoring. [ASM §7-S2] [ASM §6.3]
import { expect, test } from '@playwright/test';
import { call, expectNoAdvice, onboard, open, reset, rmApprove, scanCustomer } from './helpers.ts';

const ID = 'SME1091';
const PRODUCT = 'Bao thanh toán nội địa VPBank'; // P-VPB-FACT

test.beforeEach(async ({ request }) => reset(request));

test('S2 SME1091: VPBank only, owner sees P-VPB-FACT 4,04 tỷ after approval', async ({ page, request }) => {
  await onboard(page, ID);

  await open(page, '/app/home', 'owner', ID);
  await expect(page.getByText(/Có thể thiếu tiền từ tuần/)).toBeVisible();
  await expectNoAdvice(page, [PRODUCT, 'Số tiền đề xuất'], ['Nên vay']);
  await open(page, '/app/plan', 'owner', ID);
  await expect(page.getByText('Chuyên viên VPBank đang xem lại lời tư vấn')).toBeVisible();
  await expectNoAdvice(page, [PRODUCT, 'Số tiền đề xuất'], ['Nên vay']);

  // The RM reads a VPBank-only comparison [ASM §6.3]
  const rm = await call(request, 'rm', 'GET', `/cases/${ID}/dossier`);
  expect(rm.json.top.id).toBe('P-VPB-FACT');
  expect(rm.json.top.amount).toBe(4_035_000_000);
  expect(rm.json.ranking.every((e: { isVPB: boolean }) => e.isVPB)).toBe(true);
  expect(rm.json.nonLoan.length).toBeGreaterThan(0); // compared with not borrowing too
  await rmApprove(page, ID, `Vay 4,04 tỷ qua ${PRODUCT}`);

  await open(page, '/app/plan', 'owner', ID);
  await expect(page.getByText('Nên vay', { exact: true })).toBeVisible();
  await expect(page.getByText(PRODUCT).first()).toBeVisible();
  await expect(page.getByText('4,04 tỷ').first()).toBeVisible();
  await expect(page.getByText('Nếu không muốn vay')).toBeVisible();
  const text = await scanCustomer(page);
  for (const market of ['Techcombank', 'Vietcombank', 'BIDV', 'MB']) expect(text.split('\n')).not.toContain(market);

  await page.getByRole('link', { name: /Chuẩn bị giấy tờ/ }).click();
  await expect(page.getByText(`${PRODUCT} · VPBank`)).toBeVisible();
  await scanCustomer(page);
});
