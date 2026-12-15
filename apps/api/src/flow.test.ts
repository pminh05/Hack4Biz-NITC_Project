// SME0009 over HTTP in role order, as the demo runs it: owner → accountant → RM → owner. In-memory store,
// LLM mock. [ASM §7-S1] [ASM §6.4-P1] [ASM §6.4-P3] [ASM §Crit-Penalty]
import {
  ApiError, AskResponse, AuditResponse, CasesResponse, ConsentResponse, DossierResponse, Edit, FlagResponse, HealthResponse,
  ParamsResponse, ParamsUpdateResponse, ReviewResponse, RunStarted, RunTrace, RunView, SelfTestResponse, SnapshotResponse,
} from '@biz/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { ALL_SCOPES, testApp, type TestApp } from './test-support.ts';

let t: TestApp;
afterEach(async () => t?.dispose());

const statusOf = async (id: string) => CasesResponse.parse((await t.api('GET', '/cases', 'rm')).body).cases.find((c) => c.case_id === id)?.status;

describe('SME0009 end to end over /api/v1', () => {
  it('owner consents → accountant checks and runs → RM approves → owner reads the dossier', async () => {
    t = await testApp();
    const id = 'SME0009';
    expect(await statusOf(id)).toBe('none');

    const consent = await t.api('POST', `/cases/${id}/consent`, 'owner', { scopes: ALL_SCOPES });
    expect(consent.status).toBe(200);
    expect(ConsentResponse.parse(consent.body).scopes).toEqual(ALL_SCOPES);

    const snap = await t.api('GET', `/cases/${id}/snapshot`, 'accountant');
    expect(snap.status).toBe(200);
    expect(SnapshotResponse.parse(snap.body).items.length).toBeGreaterThan(0);
    const flag = await t.api('POST', `/cases/${id}/flags`, 'accountant', { text: 'Số phải thu của KH-01 lệch sổ kế toán' });
    expect(FlagResponse.parse(flag.body).flagId).toBeTruthy();

    const started = await t.api('POST', `/cases/${id}/runs`, 'accountant', {});
    expect(started.status).toBe(200);
    const { runId, status } = RunStarted.parse(started.body);
    expect(status).toBe('running');
    const done = RunView.parse((await t.settle(runId)).body);
    expect(done).toMatchObject({ runId, caseId: id, status: 'done', currentStep: 10 });
    expect(done.steps.map((s) => s.status)).toEqual([...Array(9).fill('done'), 'pending']);
    expect(await statusOf(id)).toBe('pending');

    // Numbers after the run; the advice stays locked for the SME side until the RM approves [ASM §6.4-P1].
    expect(HealthResponse.parse((await t.api('GET', `/cases/${id}/health`, 'owner')).body).runId).toBe(runId);
    for (const role of ['owner', 'accountant'] as const) {
      const locked = await t.api('GET', `/cases/${id}/dossier`, role);
      expect(locked.status).toBe(423);
      expect(ApiError.parse(locked.body).error.code).toBe('AWAITING_RM');
    }
    const draft = await t.api('GET', `/cases/${id}/dossier`, 'rm');
    expect(DossierResponse.parse(draft.body)).toMatchObject({ status: 'pending', runId });
    const trace = RunTrace.parse((await t.api('GET', `/runs/${runId}/trace`, 'ops')).body);
    expect(trace.llmCalls.map((c) => c.mode)).toEqual(['mock', 'mock']);
    expect(trace).toMatchObject({ budgetUsd: expect.any(Number), spentUsd: 0 }); // P12 finding 9: the cap and every run's spend

    const note = await t.api('PATCH', `/cases/${id}/note`, 'rm', { note: 'Anh/chị chuẩn bị bản sao hợp đồng đầu ra.' });
    expect(Edit.parse(note.body)).toMatchObject({ field: 'rmNote', after: 'Anh/chị chuẩn bị bản sao hợp đồng đầu ra.' });
    const approve = await t.api('POST', `/cases/${id}/review`, 'rm', { action: 'approve' });
    expect(ReviewResponse.parse(approve.body)).toEqual({ status: 'approved' });

    const seen = await t.api('GET', `/cases/${id}/dossier`, 'owner');
    expect(seen.status).toBe(200);
    expect(DossierResponse.parse(seen.body)).toMatchObject({ status: 'approved', runId, rmNote: 'Anh/chị chuẩn bị bản sao hợp đồng đầu ra.' });
    const ask = await t.api('POST', `/cases/${id}/ask`, 'owner', { question: 'Vì sao Bizziz chọn phương án này?' });
    expect(AskResponse.parse(ask.body).answer).toBeTruthy();
    expect(await statusOf(id)).toBe('approved');

    // The orchestrator logs each state change once; the API adds nothing on top.
    await t.orch.idle();
    const audit = AuditResponse.parse((await t.api('GET', `/audit?caseId=${id}`, 'ops')).body).events;
    expect(audit.map((e) => e.action.split(':')[0]).sort()).toEqual([
      'Báo số liệu cần kiểm', 'Duyệt lời tư vấn', 'Gửi chuyên viên duyệt (Nháp → Chờ duyệt)', 'Phân loại ghi chú của kế toán',
      'Soạn xong Hồ sơ tư vấn (Nháp)', 'Sửa ghi chú gửi khách', 'Xác nhận số liệu, bắt đầu phân tích',
      'Đồng ý tra CIC và dùng dữ liệu (CIC, tài khoản, hóa đơn)',
    ]);
    expect(new Set(t.reads)).toEqual(new Set([id])); // one case read, ever [ASM §Crit-Penalty]
  });

  it('a return with a reason reruns: the response names the new run to poll, then the case is pending again', async () => {
    t = await testApp();
    const id = 'SME1091';
    await t.api('POST', `/cases/${id}/consent`, 'owner', { scopes: ALL_SCOPES });
    const first = RunStarted.parse((await t.api('POST', `/cases/${id}/runs`, 'accountant', {})).body).runId;
    await t.settle(first);
    const back = await t.api('POST', `/cases/${id}/review`, 'rm', { action: 'return', reason: 'Xin xác nhận lại nguồn trả nợ' });
    const r = ReviewResponse.parse(back.body);
    expect(r.status).toBe('running');
    expect(r.runId).toBeTruthy();
    expect(r.runId).not.toBe(first);
    expect(RunView.parse((await t.settle(r.runId!, 'rm')).body).status).toBe('done');
    expect(DossierResponse.parse((await t.api('GET', `/cases/${id}/dossier`, 'rm')).body)).toMatchObject({ status: 'pending', runId: r.runId });
  });

  it('ops reads and changes params (impact on the 7 sample cases), reads the audit, runs the self-test', async () => {
    t = await testApp();
    const before = ParamsResponse.parse((await t.api('GET', '/params', 'ops')).body).params;
    const put = await t.api('PUT', '/params', 'ops', { bufferDays: before.bufferDays + 5 });
    const upd = ParamsUpdateResponse.parse(put.body);
    expect([upd.params.bufferDays, upd.impact.length]).toEqual([before.bufferDays + 5, 7]);
    const after = ParamsResponse.parse((await t.api('GET', '/params', 'ops')).body);
    expect(after.params.bufferDays).toBe(before.bufferDays + 5);
    expect(after.defaults).toMatchObject({ bufferDays: before.bufferDays, evalDate: '2026-12-03' }); // P12 finding 9: no copy in the console
    const audit = AuditResponse.parse((await t.api('GET', '/audit', 'rm')).body).events;
    expect(audit.map((e) => [e.role, e.action])).toEqual([['ops', `Đổi tham số bufferDays thành ${before.bufferDays + 5}`]]);
    expect(audit[0]!.shownAt).toMatch(/^\d{2}:\d{2} 03\/12\/2026$/); // the demo clock, next to the demo dates
    const st = SelfTestResponse.parse((await t.api('GET', '/selftest', 'ops')).body);
    expect(st.tests.filter((x) => x.pass)).toHaveLength(13);
    expect(st.practice?.every((p) => p.pass)).toBe(true);
  }, 60_000);

  it('the demo bar resets a case to the start', async () => {
    t = await testApp();
    await t.api('POST', '/cases/SME0007/consent', 'owner', { scopes: ALL_SCOPES });
    const reset = await t.api('POST', '/demo/reset', 'owner', { caseId: 'SME0007' });
    expect(reset.body).toEqual({ reset: ['SME0007'] });
    expect(await statusOf('SME0007')).toBe('none');
    // Without a case: every case, and the params back to their defaults
    await t.api('PUT', '/params', 'ops', { bufferDays: 21 });
    expect((await t.api('POST', '/demo/reset', 'ops', {})).status).toBe(200);
    const p = ParamsResponse.parse((await t.api('GET', '/params', 'ops')).body);
    expect(p.params).toEqual(p.defaults);
  });
});
