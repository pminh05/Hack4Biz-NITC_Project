// End to end on an in-memory store (PGlite), LLM in mock mode. The "Xong khi" list of docs/plans/P05-orchestrator.md.
import {
  AuditResponse, ConsentResponse, DossierResponse, HealthResponse, RunStarted, RunTrace, RunView, SnapshotResponse,
} from '@biz/contracts';
import { loadCase } from '@biz/data';
import { afterEach, describe, expect, it } from 'vitest';
import { DISCLAIMER } from '../llm/index.ts';
import { evaluate } from '../steps/index.ts';
import { outputs } from './run/db.ts';
import { ALL_SCOPES, codeOf, testOrch, toPending, type TestOrch } from './test-support.ts';

let o!: TestOrch;
afterEach(async () => {
  await o?.dispose();
  o = undefined as unknown as TestOrch; // each test makes its own
});

describe('orchestrator [ASM §6.4-P1] [ASM §6.4-P3] [ASM §Crit-Penalty]', () => {
  it('SME0009 goes the whole way: consent → run → pending → approve → the owner sees the dossier', async () => {
    o = await testOrch();
    const id = 'SME0009';
    expect(await o.caseView(id, 'owner')).toMatchObject({ status: 'none', health: null, dossier: null, run: null });
    expect(ConsentResponse.parse(await o.consent(id, ALL_SCOPES, 'owner')).scopes).toEqual(ALL_SCOPES);

    const started = RunStarted.parse(await o.startRun(id, {}, 'accountant'));
    expect(started.status).toBe('running');
    expect((await o.caseView(id, 'owner')).status).toBe('running'); // observable while it works
    expect(RunView.parse(await o.runView(started.runId)).status).toBe('running');
    await o.idle();

    const waiting = await o.caseView(id, 'owner');
    expect(waiting).toMatchObject({ status: 'pending', dossier: null, adviceLocked: true });
    expect(HealthResponse.parse(waiting.health).runId).toBe(started.runId);
    expect(await codeOf(() => o.dossier(id, 'owner'))).toBe('AWAITING_RM');
    expect(await codeOf(() => o.dossier(id, 'accountant'))).toBe('AWAITING_RM');
    expect(DossierResponse.parse(await o.dossier(id, 'rm')).runId).toBe(started.runId);

    // Ten steps, the engine of src/steps, one LlmCall after step 3 and one after step 9.
    const trace = RunTrace.parse(await o.runTrace(started.runId, id));
    expect(trace.steps.map((s) => [s.step, s.name, s.status])).toEqual([
      [1, 'consent', 'done'], [2, 'analyze', 'done'], [3, 'forecast', 'done'], [4, 'eligibility', 'done'], [5, 'feasibility', 'done'],
      [6, 'rank', 'done'], [7, 'gate', 'done'], [8, 'scope', 'done'], [9, 'recommend', 'done'], [10, 'review', 'pending'],
    ]);
    expect(trace.llmCalls.map((c) => [c.job, c.mode])).toEqual([['explainHealth', 'mock'], ['draftDossier', 'mock']]);
    const engine = evaluate(loadCase(id));
    expect((await outputs(o.store, started.runId))!.result).toEqual(engine);

    expect(await o.review(id, { action: 'approve' }, { role: 'rm', name: 'RM Tuấn (RM-07)' })).toEqual({ status: 'approved' });
    const seen = DossierResponse.parse(await o.dossier(id, 'owner'));
    expect(seen).toMatchObject({ status: 'approved', type: engine.type, runId: started.runId });
    expect(seen.top?.id).toBe(engine.top?.id);
    expect(seen.draft?.rationale).toContain(DISCLAIMER);
    expect(await o.caseView(id, 'owner')).toMatchObject({ status: 'approved', adviceLocked: false, review: { action: 'approve', by: 'RM Tuấn (RM-07)' } });
    expect((await o.runView(started.runId)).steps[9]).toMatchObject({ status: 'done' });

    expect(AuditResponse.parse(await o.audit({ caseId: id })).events.map((e) => e.action).reverse()).toEqual([
      'Đồng ý tra CIC và dùng dữ liệu (CIC, tài khoản, hóa đơn)', 'Xác nhận số liệu, bắt đầu phân tích',
      'Soạn xong Hồ sơ tư vấn (Nháp)', 'Gửi chuyên viên duyệt (Nháp → Chờ duyệt)', 'Duyệt lời tư vấn',
    ]);
    expect(new Set(o.reads)).toEqual(new Set([id]));
  });

  it('a return without a reason fails; with a reason Bizziz reruns as a new run, back to pending', async () => {
    o = await testOrch();
    const id = 'SME1091';
    const first = await toPending(o, id);
    expect(await codeOf(() => o.review(id, { action: 'return' }, 'rm'))).toBe('REASON_REQUIRED');
    expect(await codeOf(() => o.review(id, { action: 'return', reason: '   ' }, 'rm'))).toBe('REASON_REQUIRED');
    expect((await o.caseView(id, 'rm')).status).toBe('pending');

    const r = await o.review(id, { action: 'return', reason: 'Xin xác nhận lại nguồn trả nợ' }, 'rm');
    expect(r.status).toBe('running');
    expect(r.runId).toBeTruthy();
    expect(r.runId).not.toBe(first);
    expect((await o.caseView(id, 'owner')).review).toMatchObject({ action: 'return', reason: 'Xin xác nhận lại nguồn trả nợ', runId: first });
    await o.idle();

    const v = await o.caseView(id, 'rm');
    expect(v.status).toBe('pending');
    expect(v.dossier?.runId).toBe(r.runId);
    expect((await o.runView(first)).steps[9]).toMatchObject({ status: 'done', outputSummary: 'Trả lại: Xin xác nhận lại nguồn trả nợ' });
    expect(await codeOf(() => o.review(id, { action: 'approve', runId: first }, 'rm'))).toBe('INVALID_STATE'); // stale run
    expect((await o.review(id, { action: 'approve', runId: r.runId }, 'rm')).status).toBe('approved');
  });

  it('an approved run does not change after a params change, nor through SQL', async () => {
    o = await testOrch();
    const id = 'SME1136';
    const runId = await toPending(o, id);
    await o.review(id, { action: 'approve' }, 'rm');
    const before = await o.dossier(id, 'owner');
    const row = await o.store.one('SELECT * FROM runs WHERE run_id = ?', runId);

    const { impact } = await o.setParams({ bufferDays: 30, loanCover: 0.95 }, 'ops');
    expect(impact.some((x) => x.changed)).toBe(true);
    expect(await o.dossier(id, 'owner')).toEqual(before);
    expect(await o.store.one('SELECT * FROM runs WHERE run_id = ?', runId)).toEqual(row);
    await expect(o.store.run('UPDATE runs SET need = 0 WHERE run_id = ?', runId)).rejects.toThrow(/frozen/);
    await expect(o.store.run('UPDATE step_traces SET ms = 9 WHERE run_id = ?', runId)).rejects.toThrow(/frozen/);
    await expect(o.store.run('DELETE FROM runs WHERE run_id = ?', runId)).rejects.toThrow(/frozen/);

    // P12 finding 3: no run over an approved advice (the demo starts over with reset). A new case takes the new params.
    expect(await codeOf(() => o.startRun(id, {}, 'accountant'))).toBe('INVALID_STATE');
    const next = await toPending(o, 'SME0009');
    expect((await outputs(o.store, next))!.result.P.bufferDays).toBe(30);
    expect((await outputs(o.store, runId))!.result.P.bufferDays).toBe(14);
    expect(await o.dossier(id, 'owner')).toEqual(before);
  });

  it('no data is read before consent', async () => {
    o = await testOrch();
    const id = 'SME0009';
    const calls = [
      () => o.snapshot(id, 'accountant'), () => o.health(id, 'owner'), () => o.dossier(id, 'rm'), () => o.startRun(id, {}, 'accountant'),
      () => o.flag(id, 'Số dư sai', 'accountant'), () => o.ask(id, 'Công ty có thiếu tiền không?', 'owner'),
      () => o.note(id, 'Ghi chú', 'rm'), () => o.review(id, { action: 'approve' }, 'rm'),
    ];
    for (const f of calls) expect(await codeOf(f)).toBe('CONSENT_REQUIRED');
    expect((await o.caseView(id, 'accountant')).status).toBe('none');
    expect(o.reads).toEqual([]);
    await o.consent(id, ALL_SCOPES, 'owner');
    expect(SnapshotResponse.parse(await o.snapshot(id, 'accountant')).items.length).toBeGreaterThan(5);
    expect(o.reads).toEqual([id]);
  });

  it('case A cannot read case B', async () => {
    o = await testOrch();
    const a = 'SME0009', b = 'SME1091';
    const runA = await toPending(o, a);
    expect(await codeOf(() => o.health(b, 'rm'))).toBe('CONSENT_REQUIRED');
    expect(await codeOf(() => o.runView(runA, b))).toBe('NOT_FOUND');
    expect(await codeOf(() => o.runTrace(runA, b))).toBe('NOT_FOUND');
    expect(await codeOf(() => o.runTrace(runA, a, 'owner'))).toBe('FORBIDDEN_ROLE');
    expect((await o.runTrace(runA, a, 'rm')).caseId).toBe(a);
    expect(await o.caseView(b, 'rm')).toMatchObject({ status: 'none', run: null, health: null });
    const runB = await toPending(o, b);
    const ids = (x: unknown) => new Set(JSON.stringify(x).match(/SME\d{4}/g));
    expect(ids(await o.caseView(a, 'rm'))).toEqual(new Set([a]));
    expect(ids(await o.caseView(b, 'rm'))).toEqual(new Set([b]));
    expect((await o.dossier(a, 'rm')).runId).toBe(runA);
    expect((await o.dossier(b, 'rm')).runId).toBe(runB);
    expect((await o.audit({ caseId: a })).events.every((e) => e.caseId === a)).toBe(true);
    expect(new Set(o.reads)).toEqual(new Set([a, b]));
  });

  it('audit is append-only (and so are reviews, edits, params, llm_calls)', async () => {
    o = await testOrch();
    await toPending(o, 'SME0007');
    await o.note('SME0007', 'Cần xác nhận với khách', 'rm');
    await o.review('SME0007', { action: 'approve' }, 'rm');
    await o.setParams({ bufferDays: 21 }, 'ops');
    const n = (await o.store.one<{ n: number }>('SELECT COUNT(*) AS n FROM audit'))!.n;
    for (const t of ['audit', 'reviews', 'edits', 'params', 'llm_calls']) {
      await expect(o.store.run(`UPDATE ${t} SET id = id`)).rejects.toThrow(/append-only/);
      await expect(o.store.run(`DELETE FROM ${t}`)).rejects.toThrow(/append-only/);
    }
    expect((await o.store.one<{ n: number }>('SELECT COUNT(*) AS n FROM audit'))!.n).toBe(n);
  });
});
