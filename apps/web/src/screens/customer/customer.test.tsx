import { findBanned, findCodes, STEP_NAMES, type CaseStatus } from '@biz/contracts';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { App } from '../../App.tsx';
import { resetLanding } from '../../lib/landing.ts';
import health119 from './sme0119.health.json';

// The customer screens on a stubbed API: tabs locked before consent, a running analysis,
// a case with no shortfall (SME0119, a real health response) and a server error.

// [ASM §6.4-P2] no loan-decision wording and no internal code: the one list of @biz/contracts.
const plainOnly = (t: string) => expect([findBanned(t), findCodes(t)]).toEqual([[], []]);

const item = (id: string, status: CaseStatus, runId: string | null = null) => ({
  case_id: id, sme_id: id, loai_hinh: 'CP', ma_nganh: 'dich_vu_b2b', nganh: 'Dịch vụ doanh nghiệp', tinh_thanh: 'Hà Nội',
  pham_vi_tu_van: 'thi_truong', status, type: null, need: null, hasFlag: false, runId,
});
const run = (done: number, status: 'running' | 'done' = 'running') => ({
  runId: 'r-1', caseId: 'SME0009', status, currentStep: status === 'done' ? null : done + 1,
  steps: STEP_NAMES.map((name, i) => ({
    step: i + 1, name, ms: 400, inputSummary: '', outputSummary: '',
    status: i < done ? 'done' : i === done && status === 'running' ? 'running' : 'pending',
  })),
});

type Route = (path: string) => { status?: number; body: unknown } | undefined;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
/** A fetch stub answering by path; anything else is a 404 with an API error. */
function api(route: Route) {
  const fetch = vi.fn(async (url: string) => {
    const r = route(url.replace('/api/v1', '').split('?')[0]!);
    return r ? json(r.status ?? 200, r.body) : json(404, { error: { code: 'NOT_FOUND', message: '', trace_id: 't' } });
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}
const open = (url: string) => {
  window.history.replaceState(null, '', url);
  return render(<App />);
};
const where = () => window.location.pathname;
const pageText = () => document.body.textContent ?? '';

beforeEach(() => resetLanding());

test('not consented: the tabs are locked and tapping one sends the owner back to the connect step', async () => {
  api((p) => (p === '/cases' ? { body: { cases: [item('SME0009', 'none')] } } : undefined));
  open('/app/home?role=owner&case=SME0009&frame=web');
  expect(await screen.findByRole('heading', { name: 'Cần kết nối dữ liệu trước' })).toBeTruthy();
  const cashTab = screen.getAllByText('Dòng tiền')[0]!.closest('a,button')!;
  expect(cashTab.getAttribute('href')).toBeNull();
  fireEvent.click(cashTab);
  expect(await screen.findByText('Các mục này mở sau khi anh kết nối dữ liệu. Quay lại bước kết nối nhé.')).toBeTruthy();
  await waitFor(() => expect(where()).toBe('/app/connect'));
  expect(await screen.findByRole('heading', { name: 'Cho Bizziz xem dòng tiền của doanh nghiệp' })).toBeTruthy();
});

test('running: Tổng quan waits on the analysis, then opens when it is done', async () => {
  let progress = run(3);
  let status: CaseStatus = 'running';
  api((p) => {
    if (p === '/cases') return { body: { cases: [item('SME0009', status, 'r-1')] } };
    if (p === '/runs/r-1') return { body: progress };
    if (p === '/cases/SME0009/health') return { body: health119 };
  });
  open('/app/home?role=owner&case=SME0009&frame=web');
  await waitFor(() => expect(where()).toBe('/app/analyzing'));
  expect(await screen.findByRole('heading', { name: 'Bizziz đang xem dòng tiền 26 tuần tới' })).toBeTruthy();
  await waitFor(() => expect(screen.getAllByText('Xong')).toHaveLength(2));
  expect(screen.getAllByText('Đang làm').length).toBeGreaterThan(0);
  progress = run(10, 'done');
  status = 'pending';
  expect(await screen.findByText(/Bizziz đã phân tích xong/, undefined, { timeout: 3000 })).toBeTruthy();
  await waitFor(() => expect(where()).toBe('/app/home'));
});

test('no shortfall (SME0119): no warning to borrow, the buffer kept apart, plain words only', async () => {
  api((p) => {
    if (p === '/cases') return { body: { cases: [item('SME0119', 'pending', 'r-1')] } };
    if (p === '/runs/r-1') return { body: run(9, 'done') };
    if (p === '/cases/SME0119/health') return { body: health119 };
  });
  const { unmount } = open('/app/home?role=owner&case=SME0119&frame=web');
  expect(await screen.findByText('Không thiếu tiền, nhưng có vài tuần hơi căng')).toBeTruthy();
  expect(screen.queryByText(/Có thể thiếu tiền/)).toBeNull();
  plainOnly(pageText());
  unmount();
  open('/app/cash?role=owner&case=SME0119&frame=web');
  expect(await screen.findByRole('heading', { name: 'Dòng tiền' })).toBeTruthy();
  expect(screen.getAllByText('Không cần').length).toBeGreaterThan(0);
  expect(screen.getAllByText('Không tuần nào âm').length).toBeGreaterThan(0);
  expect(screen.getByText('4 tuần dưới mức nên giữ')).toBeTruthy();
  plainOnly(pageText());
});

// P12 finding 27: the days the buffer covers come from the server with their source [ASM §6.4-P5].
test('Dòng tiền: the days of operating cost the buffer covers are a figure with its source', async () => {
  api((p) => {
    if (p === '/cases') return { body: { cases: [item('SME0119', 'pending', 'r-1')] } };
    if (p === '/runs/r-1') return { body: run(9, 'done') };
    if (p === '/cases/SME0119/health') return { body: health119 };
  });
  open('/app/cash?role=owner&case=SME0119&frame=web');
  expect(await screen.findByRole('heading', { name: 'Dòng tiền' })).toBeTruthy();
  const page = document.body.cloneNode(true) as HTMLElement;
  page.querySelectorAll('dialog').forEach((d) => d.remove()); // the closed "Con số này từ đâu?" sheets
  expect(page.textContent).toContain('Đủ chi 14 ngày hoạt động');
  const days = screen.getAllByRole('button', { name: '14 ngày, xem nguồn và cách tính' });
  expect(days).toHaveLength(2); // the buffer tile and "Mức nên giữ là gì?"
  fireEvent.click(days[0]!);
  const sheet = (await screen.findByRole('dialog', { name: 'Con số này từ đâu?' })).textContent ?? '';
  expect(sheet).toContain('Mức nên giữ 760.106.000 ₫ × 30 / chi phí vận hành tháng 1.628.798.000 ₫ = 14 ngày');
  expect(sheet).toContain('Hồ sơ vốn lưu động của doanh nghiệp: chi phí vận hành tháng');
  plainOnly(pageText());
});

test('server error: Dòng tiền says what failed and loads again on retry', async () => {
  let isDown = true;
  api((p) => {
    if (p === '/cases') return { body: { cases: [item('SME0119', 'pending')] } };
    if (p === '/cases/SME0119/health') return isDown ? { status: 500, body: {} } : { body: health119 };
  });
  open('/app/cash?role=owner&case=SME0119&frame=web');
  expect(await screen.findByRole('heading', { name: 'Chưa tải được số liệu' })).toBeTruthy();
  expect(screen.getByText('Không kết nối được máy chủ.')).toBeTruthy();
  isDown = false;
  fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(await screen.findByRole('heading', { name: 'Dòng tiền' })).toBeTruthy();
});
