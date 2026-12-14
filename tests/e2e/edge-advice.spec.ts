// Edge cases of the advice itself [ASM §Crit-MVP]: a loss-making order, no shortfall but thin weeks,
// a rate the bank does not publish, a household business, marketplace revenue still to come in.
import { expect, test } from '@playwright/test';
import { approve, call, caseItem, expectNoAdvice, open, prepare, reset, rmApprove, scanCustomer } from './helpers.ts';

test.beforeEach(async ({ request }) => reset(request));

test('SME1123: the order that needs the cash is loss-making → no loan', async ({ page, request }) => {
  await prepare(request, 'SME1123');
  const rm = await call(request, 'rm', 'GET', '/cases/SME1123/dossier');
  expect(rm.json.type).toBe('no_borrow');
  expect(rm.json.gate.map((g: { k: string }) => g.k)).toContain('Vay để làm đơn lỗ'); // [ASM §2-Q4]
  await open(page, '/app/plan', 'owner', 'SME1123');
  await expectNoAdvice(page, ['Đơn hàng cần vốn đang lỗ'], ['Chưa nên vay']);
  await rmApprove(page, 'SME1123', 'Không nên vay lúc này');
  await open(page, '/app/plan', 'owner', 'SME1123');
  await expect(page.getByText('Chưa nên vay lúc này')).toBeVisible();
  await expect(page.getByText('Đơn hàng cần vốn đang lỗ')).toBeVisible();
  await expect(page.getByText(/Vay để làm đơn chỉ làm lỗ thêm\./)).toBeVisible();
  await scanCustomer(page);
});

test('SME0119: no shortfall, weeks below the buffer → no loan just to fill the buffer', async ({ page, request }) => {
  await prepare(request, 'SME0119');
  await open(page, '/app/home', 'owner', 'SME0119');
  await expect(page.getByText('Không thiếu tiền, nhưng có tuần sát đáy')).toBeVisible();
  await scanCustomer(page);
  await open(page, '/app/cash', 'owner', 'SME0119');
  await expect(page.getByText(/^\d+ tuần dưới mức nên giữ$/)).toBeVisible();
  await expect(page.getByText('Không cần', { exact: true }).first()).toBeVisible(); // need 0: the buffer is apart from B(k)
  await scanCustomer(page);
  const rm = await call(request, 'rm', 'GET', '/cases/SME0119/dossier');
  expect([rm.json.type, rm.json.top]).toEqual(['none_thin', null]);
  await rmApprove(page, 'SME0119', 'Không cần vay trong 26 tuần tới');
  await open(page, '/app/plan', 'owner', 'SME0119');
  await expect(page.getByText('Chị chưa cần vay')).toBeVisible();
  await expect(page.getByText(/Số dư không âm tuần nào\. Có \d+ tuần sát đáy/)).toBeVisible();
  await scanCustomer(page);
});

test('SME1221: VPBank publishes no rate for Grow 500 → illustrative rate, labelled, cost still computed', async ({ page, request }) => {
  await prepare(request, 'SME1221');
  expect((await call(request, 'owner', 'GET', '/cases/SME1221/dossier')).status).toBe(423);
  const { top } = await approve(request, 'SME1221');
  expect([top.id, top.rateBasis]).toEqual(['P-VPB-GROW', 'mot_phan_cong_khai']); // page states the cap, not the rate
  expect(top.rate).toBeGreaterThan(0);
  expect(top.cost).toBeGreaterThan(0);
  expect(top.rateHow).toMatch(/Nội suy CIC .* trong dải 22%–28%/);
  const owner = await call(request, 'owner', 'GET', '/cases/SME1221/dossier');
  expect([owner.status, owner.json.top.rateBasis]).toEqual([200, 'mot_phan_cong_khai']);
  // The RM queue lists the case once it has a state (the demo bar only offers the 7 sample cases)
  await open(page, '/console/queue', 'rm', 'SME0009');
  await expect(page.getByRole('row', { name: /SME1221/ })).toContainText('Đã duyệt lời tư vấn');
});

test('SME1301: household business → enterprise-only products ruled out, the household product kept', async ({ page, request }) => {
  await prepare(request, 'SME1301');
  const rm = await call(request, 'rm', 'GET', '/cases/SME1301/dossier');
  expect(rm.json.ranking.map((e: { id: string }) => e.id)).toContain('P-VPB-HKD');
  const enterpriseOnly = rm.json.excluded.filter((e: { fails: { text: string }[] }) => e.fails.some((f) => f.text === 'Sản phẩm chỉ dành cho doanh nghiệp'));
  expect(enterpriseOnly.length).toBeGreaterThan(5); // [ASM §AppA-1]
  await open(page, '/console/case', 'rm', 'SME1301');
  await expect(page.getByText('Sản phẩm chỉ dành cho doanh nghiệp').first()).toBeVisible();
  await expect(page.getByText('P-VPB-HKD').first()).toBeVisible();
  await rmApprove(page, 'SME1301', 'Không nên vay lúc này');
  await open(page, '/app/plan', 'owner', 'SME1301');
  await expect(page.getByText('Chưa nên vay lúc này')).toBeVisible();
  await expect(page.getByText('Chưa thấy tiền để trả khoản vay')).toBeVisible();
  await scanCustomer(page);
});

test('SME1196: marketplace revenue still to come in → unsecured products ruled out, seller advance first', async ({ page, request }) => {
  await prepare(request, 'SME1196');
  const rm = await call(request, 'rm', 'GET', '/cases/SME1196/dossier');
  expect([rm.json.type, rm.json.top.id, rm.json.top.amount]).toEqual(['borrow', 'P-VPB-ECOM', 320_000_000]);
  expect(rm.json.top.src.vSrc).toContain('doanh_thu_san_cho_ve_vnd');
  const held = rm.json.excluded.filter((e: { fails: { text: string }[] }) => e.fails.some((f) => f.text.startsWith('Doanh thu sàn đang chờ về')));
  expect(held.map((e: { id: string }) => e.id)).toEqual(expect.arrayContaining(['P-VPB-OD-HDDT', 'P-VPB-GROW', 'P-VPB-REV'])); // [ASM §AppA-9]
  expect((await call(request, 'owner', 'GET', '/cases/SME1196/dossier')).status).toBe(423);
  expect((await caseItem(request, 'SME1196', 'owner'))?.type ?? null).toBeNull();
  await approve(request, 'SME1196');
  expect((await call(request, 'owner', 'GET', '/cases/SME1196/dossier')).json.top.id).toBe('P-VPB-ECOM');
  await open(page, '/console/queue', 'rm', 'SME0009');
  await expect(page.getByRole('row', { name: /SME1196/ })).toContainText('Đã duyệt lời tư vấn');
});
