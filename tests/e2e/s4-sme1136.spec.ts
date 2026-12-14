// S4 · SME1136: a garment order needs cash before 23/12; order financing, then a later submit date. [ASM §7-S4]
import { expect, test } from '@playwright/test';
import { call, expectNoAdvice, onboard, open, reset, rmApprove, scanCustomer } from './helpers.ts';

const ID = 'SME1136';
const PO = 'Tài trợ đơn hàng VPBank'; // P-VPB-PO
const REV = 'Vay vốn lưu động tuần hoàn'; // P-VPB-REV

test.beforeEach(async ({ request }) => reset(request));

test('S4 SME1136: P-VPB-PO 3,89 tỷ repaid by the order', async ({ page, request }) => {
  await onboard(page, ID);
  await open(page, '/app/home', 'owner', ID);
  await expectNoAdvice(page, [PO, 'Số tiền đề xuất'], ['Nên vay']);

  const rm = await call(request, 'rm', 'GET', `/cases/${ID}/dossier`);
  expect(rm.json.top.id).toBe('P-VPB-PO');
  expect(rm.json.top.src.repay.name).toContain('DH-SME1136-01'); // repaid by the order itself
  await rmApprove(page, ID, `Vay 3,89 tỷ qua ${PO}`);

  await open(page, '/app/plan', 'owner', ID);
  await expect(page.getByText('Nên vay', { exact: true })).toBeVisible();
  await expect(page.getByText(PO).first()).toBeVisible();
  await expect(page.getByText('3,89 tỷ').first()).toBeVisible();
  await expect(page.getByText(/Nộp hồ sơ trước .* để tiền về trước khoản chi lớn 23\/12\/2026\./)).toBeVisible();
  await scanCustomer(page);
});

test('S4 SME1136 submitted on 15/12/2026: partial loan P-VPB-REV 2 tỷ, 1,89 tỷ left without a loan', async ({ page, request }) => {
  await onboard(page, ID, '15/12/2026'); // the accountant enters the submit date on Kiểm số liệu
  await open(page, '/app/plan', 'owner', ID);
  await expectNoAdvice(page, [REV, 'Số tiền đề xuất'], ['Vay một phần']);

  const rm = await call(request, 'rm', 'GET', `/cases/${ID}/dossier`);
  expect([rm.json.type, rm.json.top.id, rm.json.top.amount, rm.json.remaining]).toEqual(['partial', 'P-VPB-REV', 2_000_000_000, 1_890_000_000]);
  await rmApprove(page, ID, `Vay một phần, 2 tỷ qua ${REV}`);

  await open(page, '/app/plan', 'owner', ID);
  await expect(page.getByText('Vay một phần', { exact: true })).toBeVisible();
  await expect(page.getByText(REV).first()).toBeVisible();
  await expect(page.getByText('2 tỷ', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Khoản này chỉ phủ một phần. Còn thiếu khoảng 1,89 tỷ, cần xử lý bằng các cách không vay bên dưới.')).toBeVisible();
  await scanCustomer(page);
});
