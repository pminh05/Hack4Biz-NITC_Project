import { findBanned, findCodes, STEP_NAMES, type CaseStatus } from '@biz/contracts';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { App } from '../../App.tsx';
import { resetLanding } from '../../lib/landing.ts';
import { navigate } from '../../router.tsx';
import dossier7 from './sme0007.dossier.json';
import health7 from './sme0007.health.json';
import dossier9 from './sme0009.dossier.json';
import health9 from './sme0009.health.json';

// Phương án, Giấy tờ and Hỏi Bizziz on a stubbed API with real responses (SME0009 borrow,
// SME0007 no_borrow): the wait before the RM approves, the offer, the no-loan plan, the chat.

const LEAD = 'Vay vốn lưu động ngắn hạn có bảo đảm';

const item = (id: string, status: CaseStatus) => ({
  case_id: id, sme_id: id, loai_hinh: 'TNHH', ma_nganh: 'phan_phoi', nganh: 'Phân phối', tinh_thanh: 'Đồng Nai',
  pham_vi_tu_van: 'thi_truong', status, type: null, need: null, hasFlag: false, runId: 'r-1',
});
const done = {
  runId: 'r-1', caseId: 'SME0009', status: 'done', currentStep: null,
  steps: STEP_NAMES.map((name, i) => ({ step: i + 1, name, ms: 400, inputSummary: '', outputSummary: '', status: 'done' })),
};
const awaiting = { status: 423, body: { error: { code: 'AWAITING_RM', message: 'Chờ chuyên viên', trace_id: 't' } } };

type Reply = { status?: number; body: unknown } | undefined;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
/** A fetch stub for one case: its list item, the finished run, health, and whatever `more` answers. */
function api(id: string, status: CaseStatus, health: unknown, more: (path: string) => Reply = () => undefined) {
  const fetch = vi.fn(async (url: string) => {
    const p = url.replace('/api/v1', '');
    const r: Reply = p === '/cases' ? { body: { cases: [item(id, status)] } }
      : p === '/runs/r-1' ? { body: done }
        : p === `/cases/${id}/health` ? { body: health }
          : more(p);
    return r ? json(r.status ?? 200, r.body) : json(404, { error: { code: 'NOT_FOUND', message: '', trace_id: 't' } });
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}
const open = (path: string, id: string, extra = '') => {
  window.history.replaceState(null, '', `${path}?role=owner&case=${id}&frame=web${extra}`);
  return render(<App />);
};
const text = () => document.body.textContent ?? '';
/** The link with this label goes to `path`; go there the way the app's router does. */
function follow(label: string, path: string) {
  const href = screen.getByText(label).closest('a')!.getAttribute('href')!;
  expect(href.startsWith(`${path}?`)).toBe(true);
  act(() => navigate(href));
}
// [ASM §6.4-P2] no loan-decision wording and no internal code: the one list of @biz/contracts.
const plainOnly = () => expect([findBanned(text()), findCodes(text())]).toEqual([[], []]);

beforeEach(() => {
  resetLanding();
  sessionStorage.clear();
});

test('pending: Phương án shows the wait and never asks for the advice', async () => {
  const fetch = api('SME0009', 'pending', health9);
  open('/app/plan', 'SME0009');
  expect(await screen.findByRole('heading', { name: 'Chuyên viên VPBank đang xem lại lời tư vấn' })).toBeTruthy();
  expect(fetch.mock.calls.some(([u]) => String(u).includes('/dossier'))).toBe(false);
  expect(text()).not.toContain(LEAD);
  plainOnly();
});

test('approved but the server still answers 423 AWAITING_RM: the wait, no advice', async () => {
  api('SME0009', 'approved', health9, (p) => (p === '/cases/SME0009/dossier' ? awaiting : undefined));
  open('/app/docs', 'SME0009');
  expect(await screen.findByRole('heading', { name: 'Chuyên viên VPBank đang xem lại lời tư vấn' })).toBeTruthy();
  expect(text()).not.toContain(LEAD);
});

test('borrow (SME0009): the offer, then the documents with "Đã có rồi"', async () => {
  api('SME0009', 'approved', health9, (p) => (p === '/cases/SME0009/dossier' ? { body: dossier9 } : undefined));
  open('/app/plan', 'SME0009');
  expect(await screen.findByText(LEAD)).toBeTruthy();
  expect(screen.getByText('Đã được chuyên viên VPBank xem lại')).toBeTruthy();
  expect(screen.getAllByText('5,31 tỷ').length).toBeGreaterThan(0);
  expect(screen.getByText('Nộp hồ sơ trước 15/12/2026 để tiền về trước khoản chi lớn 25/12/2026.')).toBeTruthy();
  expect(screen.getByText('Dùng hạn mức vốn lưu động đang có')).toBeTruthy();
  plainOnly();
  // The bank gets the account statements itself: not the customer's to bring [ASM §AppC-N6].
  follow('Chuẩn bị giấy tờ · còn thiếu 3', '/app/docs');
  expect(await screen.findByRole('heading', { name: 'Giấy tờ cần chuẩn bị' })).toBeTruthy();
  expect(screen.getAllByText('Đã có 4/7').length).toBeGreaterThan(0);
  expect(screen.getAllByRole('button', { name: 'Đã có rồi' })).toHaveLength(3);
  fireEvent.click(screen.getAllByRole('button', { name: 'Đã có rồi' })[0]!);
  expect((await screen.findAllByText('Đã có 5/7')).length).toBeGreaterThan(0);
  plainOnly();
});

test('no_borrow (SME0007): the reasons, then the plan without a loan', async () => {
  api('SME0007', 'approved', health7, (p) => (p === '/cases/SME0007/dossier' ? { body: dossier7 } : undefined));
  open('/app/plan', 'SME0007');
  expect(await screen.findByRole('heading', { name: 'Chưa nên vay lúc này' })).toBeTruthy();
  expect(screen.getByText('Bán hàng đang lỗ sau chi phí')).toBeTruthy();
  expect(screen.queryByText(/Chuẩn bị giấy tờ/)).toBeNull();
  plainOnly();
  follow('Xem kế hoạch từng bước', '/app/docs');
  expect(await screen.findByRole('heading', { name: 'Xoay tiền không cần vay' })).toBeTruthy();
  expect(screen.getAllByText('Đã làm 0/5').length).toBeGreaterThan(0);
  fireEvent.click(screen.getAllByRole('button', { name: 'Đánh dấu đã làm' })[0]!);
  expect((await screen.findAllByText('Đã làm 1/5')).length).toBeGreaterThan(0);
  plainOnly();
});

// P12 finding 27: the server sends these figures with their source [ASM §6.4-P5]; a tap shows where they come from.
/** The page as read, without the closed "Con số này từ đâu?" sheets (each <Num> keeps one in a <dialog>). */
const seen = () => {
  const page = document.body.cloneNode(true) as HTMLElement;
  page.querySelectorAll('dialog').forEach((d) => d.remove());
  return page.textContent ?? '';
};
async function sourceOf(display: string) {
  fireEvent.click(screen.getAllByRole('button', { name: `${display}, xem nguồn và cách tính` })[0]!);
  const sheet = (await screen.findByRole('dialog', { name: 'Con số này từ đâu?' })).textContent ?? '';
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
  return sheet;
}

// Mentor feedback 26/12: interest, principal and total each year under three methods, against the business's cash
// [ASM §2-Q3] [ASM §AppC-N3].
test('the yearly repayment plan: a term, the suggested method, each year against the cash; no plan without a loan', async () => {
  api('SME0009', 'approved', health9, (p) => (p === '/cases/SME0009/dossier' ? { body: dossier9 } : undefined));
  const borrow = open('/app/plan', 'SME0009');
  expect(await screen.findByText('Kế hoạch trả nợ theo năm')).toBeTruthy();
  expect(seen()).toContain('danh mục chưa có khoản vay nhiều năm'); // said to be an assumption [ASM §5.2]
  const rows = () => within(screen.getAllByRole('table').at(-1)!).getAllByRole('row').slice(1).map((r) => {
    const row = r.cloneNode(true) as HTMLElement;
    row.querySelectorAll('dialog').forEach((d) => d.remove());
    return [...row.querySelectorAll('td')].map((c) => c.textContent);
  });
  // 5,306 tr at 10.36% over 3 years, equal principal.
  expect(seen()).toContain('Gốc trả đều là hợp');
  expect(rows()).toEqual([
    ['1', '550 tr', '1,77 tỷ', '2,32 tỷ', '3,39 tỷ', '1,08 tỷĐủ'],
    ['2', '366 tr', '1,77 tỷ', '2,14 tỷ', '4,19 tỷ', '2,05 tỷĐủ'],
    ['3', '183 tr', '1,77 tỷ', '1,95 tỷ', '4,19 tỷ', '2,24 tỷĐủ'],
  ]);
  // Over 2 years year 1 is tight under every method: the fixed payment is suggested and shown.
  fireEvent.click(screen.getByRole('radio', { name: '2 năm' }));
  expect(seen()).toContain('Niên kim cố định là cách đỡ căng nhất');
  expect(rows().map((r) => r[3])).toEqual(['3,07 tỷ', '3,07 tỷ']);
  fireEvent.click(screen.getByRole('radio', { name: 'Gốc trả đều' }));
  expect(rows()[0]).toEqual(['1', '550 tr', '2,65 tỷ', '3,2 tỷ', '3,39 tỷ', '192 trSát']);
  expect(await sourceOf('3,2 tỷ')).toContain('gốc = 5.306.000.000 ₫ / 2 năm = 2.653.000.000 ₫');
  plainOnly();
  borrow.unmount();
  resetLanding();
  api('SME0007', 'approved', health7, (p) => (p === '/cases/SME0007/dossier' ? { body: dossier7 } : undefined));
  open('/app/plan', 'SME0007');
  expect(await screen.findByRole('heading', { name: 'Chưa nên vay lúc này' })).toBeTruthy();
  expect(seen()).not.toContain('Kế hoạch trả nợ theo năm');
});

test('the plan\'s "cheaper by" and non-loan total are the server\'s figures, with their source', async () => {
  api('SME0009', 'approved', health9, (p) => (p === '/cases/SME0009/dossier' ? { body: dossier9 } : undefined));
  const borrow = open('/app/plan', 'SME0009');
  expect(await screen.findByText(LEAD)).toBeTruthy();
  expect(seen()).toContain('Rẻ hơn gói Vay vốn lưu động tuần hoàn của VPBank khoảng 38 tr.');
  expect(await sourceOf('38 tr')).toContain('285.768.077 ₫ − chi phí Vay vốn lưu động ngắn hạn có bảo đảm 247.268.322 ₫');
  expect(seen()).toContain('Cộng lại được khoảng 7,58 tỷ nếu đối tác đồng ý.');
  expect(await sourceOf('7,58 tỷ')).toContain('= 7.584.529.000 ₫');
  borrow.unmount();
  resetLanding();
  api('SME0007', 'approved', health7, (p) => (p === '/cases/SME0007/dossier' ? { body: dossier7 } : undefined));
  open('/app/plan', 'SME0007');
  expect(await screen.findByRole('heading', { name: 'Chưa nên vay lúc này' })).toBeTruthy();
  expect(seen()).toContain('Cộng lại được khoảng 1,65 tỷ nếu đối tác đồng ý.');
  expect(await sourceOf('1,65 tỷ')).toContain('Sổ phải thu: số tiền còn lại');
  plainOnly();
});

test('Hỏi Bizziz: a chip from Tổng quan asks once, a template answer says so, advice questions wait', async () => {
  const answer = { answer: 'Dạ có. Số dư thấp nhất −4,96 tỷ. Đây là tư vấn, chưa phải quyết định cấp tín dụng.', numberIds: ['minB'], fallback: true };
  const fetch = api('SME0009', 'pending', health9, (p) => (p === '/cases/SME0009/ask' ? { body: answer } : undefined));
  open('/app/ask', 'SME0009', '&q=1');
  expect(await screen.findByText('Dạ có. Số dư thấp nhất −4,96 tỷ.')).toBeTruthy();
  expect(screen.getByText('Câu trả lời mẫu')).toBeTruthy();
  expect(fetch.mock.calls.filter(([u]) => String(u).endsWith('/ask'))).toHaveLength(1);
  await waitFor(() => expect(window.location.search).not.toContain('q=1'));
  // The question is both in "Hỏi nhanh" and in the chips under the chat: each one waits for the review.
  const locked = screen.getAllByRole('button', { name: /Vì sao chọn phương án này/ });
  expect(locked.length).toBeGreaterThan(0);
  for (const b of locked) fireEvent.click(b);
  expect((await screen.findAllByText('Câu này sẽ mở khi chuyên viên VPBank duyệt xong lời tư vấn.')).length).toBeGreaterThan(0);
  expect(fetch.mock.calls.filter(([u]) => String(u).endsWith('/ask'))).toHaveLength(1);
  plainOnly();
});

test('Hỏi Bizziz: a new analysis of the case (demo reset, rerun after a return) starts a clean chat', async () => {
  const said = 'Dạ có. Số dư thấp nhất −4,96 tỷ.';
  const answer = { answer: `${said} Đây là tư vấn, chưa phải quyết định cấp tín dụng.`, numberIds: ['minB'], fallback: true };
  api('SME0009', 'pending', health9, (p) => (p === '/cases/SME0009/ask' ? { body: answer } : undefined));
  const first = open('/app/ask', 'SME0009', '&q=1');
  expect(await screen.findByText(said)).toBeTruthy();
  first.unmount();
  resetLanding();
  const fetch = api('SME0009', 'pending', { ...health9, runId: 'r-new' });
  open('/app/ask', 'SME0009');
  await waitFor(() => expect(fetch.mock.calls.some(([u]) => String(u).endsWith('/health'))).toBe(true));
  await act(async () => {});
  expect(screen.queryByText(said)).toBeNull();
});
