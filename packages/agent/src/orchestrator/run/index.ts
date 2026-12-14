// Block `run`: steps 2–9 with the real engine (src/steps), one StepTrace per step, explainHealth after step 3
// and draftDossier after step 9 (one LlmCall each), then the dossier goes to the RM (step 10, pending).
// Async: the case is "running" while it works. It starts from "consented" or "returned" only; otherwise
// INVALID_STATE (409). [ASM §6.2] [ASM §6.4-P1]
import { randomUUID } from 'node:crypto';
import type { Atom, LlmCall, Params } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import { draftDossier, explainHealth, type JobResult } from '../../llm/index.ts';
import { caseContext, causes, decide, eligibility, feasibility, forecast, gate, metrics, rank, recommend, scope } from '../../steps/index.ts';
import { ownRows } from '../../steps/values.ts';
import { demoTime } from '../clock.ts';
import { requireConsent } from '../consent/index.ts';
import type { Ctx } from '../context.ts';
import { AGENT, allow, fail, invalidParams, type Who } from '../errors.ts';
import { failRun, finishRun, getRun, insertRun, setStep, staleRuns, steps, type Run } from './db.ts';
import * as line from './summaries.ts';

export type RunStarted = { runId: string; status: 'running' };

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Current params, with the case's submission date (A-08) on top. Out of range: INVALID_INPUT (422). */
export function runParams(ctx: Ctx, submitDate: string): Params {
  try {
    return resolveParams({ ...ctx.params(), submitDate });
  } catch (e) {
    return invalidParams(e);
  }
}

export function startRun(ctx: Ctx, caseId: string, body: { submitDate?: string }, who: Who | 'agent'): RunStarted {
  const a = who === 'agent' ? AGENT : allow('startRun', who);
  const st = requireConsent(ctx, caseId);
  if (ctx.active.has(caseId) || st.status === 'running' || st.status === 'draft') fail('INVALID_STATE', 'Bizziz đang phân tích hồ sơ này');
  // [ASM §6.4-P1] A new run only from consent or after an RM return: never under review, never over an approved advice.
  if (st.status === 'pending') fail('INVALID_STATE', 'Hồ sơ đang chờ chuyên viên duyệt, chưa chạy lại được');
  if (st.status === 'approved') fail('INVALID_STATE', 'Lời tư vấn đã được chuyên viên xem lại, không chạy lại');
  const submitDate = body.submitDate ?? st.submitDate;
  const params = runParams(ctx, submitDate);
  const runId = `r-${randomUUID()}`;
  const origin = who === 'agent' ? 'return' : 'start';
  ctx.store.tx(() => {
    insertRun(ctx.store, { runId, caseId, origin, prevStatus: st.status, params }, `Đồng ý lúc ${demoTime(st.consentAt!, params.evalDate)}`);
    ctx.store.putCase(caseId, { status: 'running', runId, submitDate });
    const audit = (action: string) => ctx.store.audit({ actor: a.name, role: a.role, caseId, action });
    if (submitDate !== st.submitDate) audit(`Đổi ngày nộp hồ sơ thành ${submitDate || 'ngày đánh giá'}`);
    audit(origin === 'return' ? 'Chạy lại theo lý do chuyên viên trả lại (Trả lại → Đang phân tích)' : 'Xác nhận số liệu, bắt đầu phân tích');
  });
  const done = execute(ctx, getRun(ctx.store, runId)!).finally(() => ctx.active.delete(caseId));
  ctx.active.set(caseId, done);
  ctx.track(done);
  return { runId, status: 'running' };
}

type Step<T> = { value: T } & line.Line;

async function execute(ctx: Ctx, run: Run): Promise<void> {
  const { store } = ctx;
  const { runId, caseId, params: P } = run;
  let current = 2;
  const step = async <T>(n: number, fn: () => Step<T> | Promise<Step<T>>): Promise<T> => {
    current = n;
    setStep(store, runId, n, { status: 'running' });
    await sleep(ctx.stepDelayMs); // also yields, so status polls are served between steps
    const t0 = performance.now();
    const r = await fn();
    setStep(store, runId, n, { status: 'done', ms: performance.now() - t0, input: r.input, output: r.output });
    return r.value;
  };
  try {
    await sleep(0);
    const data = ctx.loadCase(caseId); // [ASM §Crit-Penalty] this case only
    if (data.case.sme_id !== caseId) throw new Error('case data does not belong to this case');
    const c = data.case;
    const job = { llm: ctx.llmFor(runId), caseId, dict: ctx.dict(caseId) };
    // [ASM §6.2-Analyze] step 2: position; the causes need the forecast window, so step 3 names them.
    const { cx, an } = await step(2, () => {
      const cx = caseContext(c, data), an = metrics(c, data, cx);
      return { value: { cx, an }, ...line.analyzeLine(data, cx, an) };
    });
    // [ASM §6.2-Forecast] [ASM §AppA-RefCash] step 3, then explainHealth [ASM §2-Q1] [ASM §2-Q2].
    const { cf, why, explained } = await step(3, async () => {
      const cf = forecast(c, ownRows(c, data.weekly), P), why = causes(c, cf, an, cx);
      const explained = await safely(() => explainHealth({ cf, an, causes: why, P }, job));
      return { value: { cf, why, explained }, ...line.forecastLine(cf, why, explained?.call ?? null) };
    });
    const elig = await step(4, () => {
      const elig = eligibility(c, data.products); // [ASM §AppA] the ten conditions, verbatim
      return { value: elig, ...line.eligibilityLine(c, data, elig) };
    });
    const evals = await step(5, () => {
      const evals = feasibility(data, cf, cx, elig, P);
      return { value: evals, ...line.feasibilityLine(cf, evals) };
    });
    const ranked = await step(6, () => {
      const ranked = rank(evals);
      return { value: ranked, ...line.rankLine(ranked) };
    });
    const { reasons, decision } = await step(7, () => {
      const reasons = gate(cf, an, P), decision = decide(cf, reasons, ranked.feasible, P);
      return { value: { reasons, decision }, ...line.gateLine(an, reasons, decision) };
    });
    const vpb = await step(8, () => {
      const vpb = scope(c, evals, ranked, decision.top);
      return { value: vpb, ...line.scopeLine(c, vpb) };
    });
    const { reco, drafted } = await step(9, async () => {
      const reco = recommend(data, cf, an, cx, ranked, decision);
      const input = { cf, an, causes: why, P, ...ranked, gate: reasons, vpb, ...reco };
      const drafted = await safely(() => draftDossier(input, job));
      return { value: { reco, drafted }, ...line.recommendLine(reco, drafted?.call ?? null) };
    });
    // Same keys as evaluate() in src/steps: the run is the engine, step by step.
    const result = {
      c, P, cf, an, ctx: cx, evals, ...ranked, gate: reasons, type: reco.type, top: reco.top, vpb,
      nonLoan: reco.nonLoan, docs: reco.docs, causes: why, conditional: reco.conditional, remaining: reco.remaining,
    };
    const agent = (action: string) => store.audit({ actor: AGENT.name, role: AGENT.role, caseId, action });
    const kept = store.tx(() => {
      if (!finishRun(store, runId, { result, explanation: explained?.output ?? null, draft: drafted?.output ?? null })) return false;
      store.putCase(caseId, { status: 'draft', doneRunId: runId });
      agent('Soạn xong Hồ sơ tư vấn (Nháp)');
      return true;
    });
    if (!kept) return;
    store.tx(() => {
      setStep(store, runId, 10, { status: 'pending', ...line.REVIEW_WAIT });
      store.putCase(caseId, { status: 'pending' });
      agent('Gửi chuyên viên duyệt (Nháp → Chờ duyệt)');
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (getRun(store, runId)?.status !== 'running') return;
    store.tx(() => {
      setStep(store, runId, current, { status: 'failed', output: 'Lỗi khi chạy bước này' });
      failRun(store, runId, msg);
      store.putCase(caseId, { status: run.prevStatus });
      store.audit({ actor: AGENT.name, role: AGENT.role, caseId, action: `Chạy lỗi ở bước ${current}, hồ sơ giữ trạng thái cũ` });
    });
  }
}

/** Runs left "running" by a stopped process are failed and their case gets its status back. */
export function recoverRuns(ctx: Ctx): void {
  const { store } = ctx;
  for (const run of staleRuns(store)) {
    store.tx(() => {
      for (const s of steps(store, run.runId)) if (s.status === 'running') setStep(store, run.runId, s.step, { status: 'failed', output: 'Tiến trình dừng giữa chừng' });
      failRun(store, run.runId, 'process stopped during the run');
      if (store.getCase(run.caseId)?.runId === run.runId) store.putCase(run.caseId, { status: run.prevStatus });
      store.audit({ actor: AGENT.name, role: AGENT.role, caseId: run.caseId, action: 'Lượt chạy dừng giữa chừng, hồ sơ giữ trạng thái cũ' });
    });
  }
}

/** An LLM job never blocks the run: jobs fall back to code-written sentences, and a crash here is caught too. */
async function safely<T>(fn: () => Promise<JobResult<T>>): Promise<{ output: T; call: LlmCall } | null> {
  try {
    return await fn();
  } catch {
    return null;
  }
}

// `pnpm atom run --case SME1136`: consent and one run on a scratch store; prints the 10-step trace.
export const atom: Atom = {
  name: 'run',
  run: async ({ smeId, data, params }) => {
    const { scratch } = await import('../scratch.ts');
    const o = scratch(data, params);
    o.consent(smeId, { cic: true, acct: true, inv: true }, 'owner');
    const { runId } = o.startRun(smeId, {}, 'accountant');
    await o.idle();
    const t = o.runTrace(runId, smeId);
    o.close();
    return { status: t.status, steps: t.steps.map((s) => `${s.step}. ${s.name} [${s.status}, ${s.ms} ms] ${s.inputSummary} → ${s.outputSummary}`), llmCalls: t.llmCalls };
  },
};
