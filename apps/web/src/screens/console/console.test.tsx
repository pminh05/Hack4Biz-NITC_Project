import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { ApiFailure, type Res } from '../../api.ts';
import { vi as copy } from '../../copy/vi.ts';
import { renderApp } from '../../test/render.tsx';
import { short } from '../../lib/format.ts';
import { customerSafe } from '../../lib/plain.ts';
import { CustomValue } from './params/CustomValue.tsx';
import { DecisionCard } from './review/DecisionCard.tsx';
import { Preview } from './review/Preview.tsx';
import sme1136 from './review/sme1136.preview.json';

// P10 rules: return needs a reason, "Duyệt" approves the advice and never a loan [ASM §6.4-P1], [ASM §6.4-P2],
// params outside their range are refused [ASM §5.3].

const LOAN_APPROVAL = /phê duyệt|duyệt (khoản )?vay|được vay|đã duyệt cho vay|giải ngân/i;
const D = copy.console.review.decision;
const calls: { method: string; url: string; body?: unknown }[] = [];

beforeEach(() => {
  calls.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ method: init?.method ?? 'GET', url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const body = url.includes('/review') ? { status: 'running', runId: 'r-2' } : url.includes('/audit') ? { events: [] } : { cases: [] };
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }));
});

const card = () => renderApp(<DecisionCard runId="r-1" status="pending" rmNote="" hasFlag={false} />, '/console/case?role=rm&case=SME1091');
const reviews = () => calls.filter((c) => c.url.endsWith('/cases/SME1091/review'));

test('the approve button says "Duyệt lời tư vấn"', () => {
  card();
  expect(screen.getByRole('button', { name: 'Duyệt lời tư vấn' })).toBeTruthy();
});

test('return without a reason is blocked before any call; with one it is sent', async () => {
  card();
  fireEvent.click(screen.getByRole('button', { name: D.return }));
  const confirm = screen.getByRole('button', { name: D.confirmReturn });
  fireEvent.click(confirm);
  expect(await screen.findByText(D.reasonRequired)).toBeTruthy();
  fireEvent.change(screen.getByRole('textbox', { name: /Lý do trả lại/ }), { target: { value: '   ' } });
  fireEvent.click(confirm);
  expect(await screen.findByText(D.reasonRequired)).toBeTruthy();
  expect(reviews()).toHaveLength(0);

  fireEvent.change(screen.getByRole('textbox', { name: /Lý do trả lại/ }), { target: { value: 'Xin xác nhận lại nguồn trả nợ' } });
  fireEvent.click(confirm);
  await waitFor(() => expect(reviews()).toHaveLength(1));
  expect(reviews()[0]).toMatchObject({ method: 'POST', body: { action: 'return', reason: 'Xin xác nhận lại nguồn trả nợ', runId: 'r-1' } });
});

// P12 finding 3: the RM approves the run on screen; the server refuses it if Bizziz has run again since.
test('approve names the run the RM is reading', async () => {
  card();
  fireEvent.click(screen.getByRole('button', { name: D.approve }));
  await waitFor(() => expect(reviews()).toHaveLength(1));
  expect(reviews()[0]!.body).toEqual({ action: 'approve', runId: 'r-1' });
});

test('no wording implies a loan approval: console copy, decision card, customer preview', () => {
  const leaves = (x: unknown): string[] =>
    typeof x === 'string' ? [x] : typeof x === 'function' ? [String(x)] : x && typeof x === 'object' ? Object.values(x).flatMap(leaves) : [];
  const { status, type, queue, review, params, tests, log, trace } = copy.console;
  for (const s of leaves({ status, type, queue, review, params, tests, log, trace })) expect(s).not.toMatch(LOAN_APPROVAL);

  const dossier = {
    type: 'borrow', status: 'pending', rmNote: 'Đã được vay, chờ giải ngân',
    top: { name: 'Vay vốn lưu động', provider: 'VPBank', amount: 3_890_000_000 },
    draft: { rationale: 'Đề xuất khoảng 3.890.000.000 ₫, dương lại ở T21 (§AppA-7).', risks: [], benefits: [], rmNote: '' },
  } as unknown as Res<'dossier'>;
  card();
  const preview = renderApp(<Preview d={dossier} weeks={[{ k: 21, start: '2027-04-22' }]} />, '/console/case?role=rm&case=SME1091').container;
  const text = document.body.textContent ?? '';
  expect(text).not.toMatch(LOAN_APPROVAL);
  expect(text).toContain('khoảng 3,89 tỷ');
  expect(text).toContain('từ tuần 22/04');
  expect(customerSafe(preview.textContent ?? '')).toBe(true); // what the customer will read, by the shared list
});

// P12 finding 10: real responses of SME1136 approved with an RM note naming an order ("DH-SME1136-01", "T21",
// "§AppA-7"), as the RM and as the owner (captured from the API, LLM mock). The preview reads as the owner's.
test('"Khách sẽ thấy" shows the very words the owner gets for the same case', () => {
  const { weeks, rm, owner } = sme1136;
  const P = copy.console.review.preview;
  renderApp(<Preview d={rm as unknown as Res<'dossier'>} weeks={weeks} />, '/console/case?role=rm&case=SME1136');
  expect(owner.rmNote).toBe('Anh gửi giúp hợp đồng của đơn số 01 trước tuần 22/04.');
  expect(screen.getByRole('heading', { level: 4 }).textContent).toBe(P.loan(owner.top.name, owner.top.provider, short(owner.top.amount)));
  expect(screen.getByText(owner.draft.rationale)).toBeTruthy();
  expect(screen.getByText(owner.rmNote)).toBeTruthy();
});

test('a parameter out of range shows an error; the server refusal shows on the field', async () => {
  const apply = vi.fn().mockRejectedValueOnce(new ApiFailure('INVALID_INPUT', 422));
  renderApp(<CustomValue apply={apply} isBusy={false} />, '/console/params?role=ops');
  const input = screen.getByRole('spinbutton', { name: copy.console.params.custom.value }) as HTMLInputElement;
  const set = (v: string) => {
    fireEvent.change(input, { target: { value: v } });
    fireEvent.blur(input);
  };
  set('0.9');
  fireEvent.click(screen.getByRole('button', { name: copy.console.params.custom.apply }));
  expect(await screen.findByText(/Ngoài khoảng cho phép/)).toBeTruthy();
  expect(apply).not.toHaveBeenCalled();

  set('0.7'); // in range, but not below loanCover 0.7: the API answers 422
  fireEvent.click(screen.getByRole('button', { name: copy.console.params.custom.apply }));
  expect(await screen.findByText(copy.console.params.custom.refused)).toBeTruthy();
  expect(apply).toHaveBeenCalledWith('partialCover', 0.7);
});
