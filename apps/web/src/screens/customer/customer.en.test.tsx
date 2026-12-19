import { findBanned, findCodes, STEP_NAMES, type CaseStatus } from '@biz/contracts';
import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import health119 from './sme0119.health.json';

// The customer app in English, its first language: the copy is read when copy/index.ts loads, so the build's
// VITE_APP_LANG is set before any import (the other suites run in Vietnamese, vitest.config.ts). The stubbed API
// answers with a real health response of SME0119 (no shortfall, four weeks below the cash buffer).
vi.hoisted(() => vi.stubEnv('VITE_APP_LANG', 'en'));
const { App } = await import('../../App.tsx');
const { resetLanding } = await import('../../lib/landing.ts');

const item = (id: string, status: CaseStatus, runId: string | null = null) => ({
  case_id: id, sme_id: id, loai_hinh: 'CP', ma_nganh: 'dich_vu_b2b', nganh: 'Dịch vụ B2B', tinh_thanh: 'Hà Nội',
  pham_vi_tu_van: 'thi_truong', status, type: null, need: null, hasFlag: false, runId,
});
const run = {
  runId: 'r-1', caseId: 'SME0119', status: 'done', currentStep: null,
  steps: STEP_NAMES.map((name, i) => ({ step: i + 1, name, ms: 400, inputSummary: '', outputSummary: '', status: 'done' })),
};
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
  resetLanding();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const p = url.replace('/api/v1', '').split('?')[0];
    if (p === '/cases') return json({ cases: [item('SME0119', 'pending', 'r-1')] });
    if (p === '/runs/r-1') return json(run);
    if (p === '/cases/SME0119/health') return json(health119);
    return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: '', trace_id: 't' } }), { status: 404 });
  }));
});

test('Overview and Cash flow speak English, with English amounts, dates and dataset names', async () => {
  window.history.replaceState(null, '', '/app/home?role=owner&case=SME0119&frame=web');
  const { unmount } = render(<App />);
  expect(await screen.findByRole('heading', { name: 'Hello Ms Thảo' })).toBeTruthy();
  expect(screen.getByText('No shortfall, but a few weeks run low')).toBeTruthy();
  expect(screen.getAllByText('B2B services').length).toBeGreaterThan(0);
  expect(screen.getAllByText('Joint-stock company · Hanoi').length).toBeGreaterThan(0);
  expect(screen.getByText('This is advice, not a lending decision.')).toBeTruthy();
  unmount();

  window.history.replaceState(null, '', '/app/cash?role=owner&case=SME0119&frame=web');
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Cash flow' })).toBeTruthy();
  expect(screen.getByText('Weeks below the cash buffer: 4')).toBeTruthy();
  expect(screen.getAllByText('No week below zero').length).toBeGreaterThan(0);
  const page = document.body.textContent ?? '';
  expect(page).toMatch(/VND \d+(\.\d+)?[BMK]/);
  expect(page).toMatch(/Next 26 weeks · \d{1,2} [A-Z][a-z]{2} 2026 to \d{1,2} [A-Z][a-z]{2} 2027/);
  expect([findBanned(page), findCodes(page)]).toEqual([[], []]);
}, 20000);
