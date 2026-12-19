// Block `run`: steps 2–9 with the real engine (src/steps), one StepTrace per step, explainHealth after step 3
// and draftDossier after step 9 (one LlmCall each), then the dossier goes to the RM (step 10, pending).
// Async: the case is "running" while it works. It starts from "consented" or "returned" only; otherwise
// INVALID_STATE (409). [ASM §6.2] [ASM §6.4-P1]
import { randomUUID } from 'node:crypto';
import { byLang, type Atom, type LlmCall, type Params } from '@biz/contracts';
import { resolveParams } from '../../../params.ts';
import { draftDossier, explainHealth, type JobResult } from '../../llm/index.ts';
import { caseContext, causes, decide, dmy, eligibility, feasibility, forecast, gate, metrics, rank, recommend, scope } from '../../steps/index.ts';
import { ownRows } from '../../steps/values.ts';
import { demoTime } from '../clock.ts';
import { requireConsent } from '../consent/index.ts';
import type { Ctx } from '../context.ts';
import { AGENT, allow, fail, invalidParams, type Who } from '../errors.ts';
import { failRun, finishRun, getRun, insertRun, setStep, type Run } from './db.ts';
import { recoverSoon } from './recover.ts';
import * as line from './summaries.ts';

export { recoverRuns, recoverSoon } from './recover.ts';
export type RunStarted = { runId: string; status: 'running' };

const T = byLang({
  en: {
    busy: 'Bizziz is already analysing this case',
    pending: 'The case is waiting for the RM to review it, so it cannot run again yet',
    reviewed: 'The RM has already reviewed this advice, so it does not run again',
    consented: (at: string) => `Permission given at ${at}`,
    submitDate: (d: string) => `Changed the submission date to ${d ? dmy(d) : 'the assessment date'}`,
    rerun: 'Rerun for the reason the RM gave (Returned → Analysing)',
    start: 'Confirmed the figures, started the analysis',
    drafted: 'Finished the advice file (Draft)',
    sent: 'Sent to the RM for review (Draft → Waiting for review)',
    stepFailed: 'This step failed',
    runFailed: (n: number) => `The run failed at step ${n}; the case keeps its previous status`,
  },
  vi: {
    busy: 'Bizziz đang phân tích hồ sơ này',
    pending: 'Hồ sơ đang chờ chuyên viên duyệt, chưa chạy lại được',
    reviewed: 'Lời tư vấn đã được chuyên viên xem lại, không chạy lại',
    consented: (at: string) => `Đồng ý lúc ${at}`,
    submitDate: (d: string) => `Đổi ngày nộp hồ sơ thành ${d || 'ngày đánh giá'}`,
    rerun: 'Chạy lại theo lý do chuyên viên trả lại (Trả lại → Đang phân tích)',
    start: 'Xác nhận số liệu, bắt đầu phân tích',
    drafted: 'Soạn xong Hồ sơ tư vấn (Nháp)',
    sent: 'Gửi chuyên viên duyệt (Nháp → Chờ duyệt)',
    stepFailed: 'Lỗi khi chạy bước này',
    runFailed: (n: number) => `Chạy lỗi ở bước ${n}, hồ sơ giữ trạng thái cũ`,
  },
});

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Current params, with the case's submission date (A-08) on top. Out of range: INVALID_INPUT (422). */
export async function runParams(ctx: Ctx, submitDate: string): Promise<Params> {
  const current = await ctx.params();
  try {
    return resolveParams({ ...current, submitDate });
  } catch (e) {
    return invalidParams(e);
  }
}

export async function startRun(ctx: Ctx, caseId: string, body: { submitDate?: string }, who: Who | 'agent'): Promise<RunStarted> {
  const a = who === 'agent' ? AGENT : allow('startRun', who);
  await recoverSoon(ctx);
  const st = await requireConsent(ctx, caseId), t = T();
  if (ctx.active.has(caseId) || st.status === 'running' || st.status === 'draft') fail('INVALID_STATE', t.busy);
  // [ASM §6.4-P1] A new run only from consent or after an RM return: never under review, never over an approved advice.
  if (st.status === 'pending') fail('INVALID_STATE', t.pending);
  if (st.status === 'approved') fail('INVALID_STATE', t.reviewed);
  const submitDate = body.submitDate ?? st.submitDate;
  const params = await runParams(ctx, submitDate);
  const runId = `r-${randomUUID()}`;
  const origin = who === 'agent' ? 'return' : 'start';
  const s = ctx.store;
  // Compare and set on the case status: of two starts (two instances), one wins, the other is INVALID_STATE.
  const started = await s.tx(async () => {
    if (!(await s.moveCase(caseId, { status: st.status }, { status: 'running', runId, submitDate }))) return false;
    await insertRun(s, { runId, caseId, origin, prevStatus: st.status, params }, t.consented(demoTime(st.consentAt!, params.evalDate)));
    const audit = (action: string) => s.audit({ actor: a.name, role: a.role, caseId, action });
    if (submitDate !== st.submitDate) await audit(t.submitDate(submitDate));
    await audit(origin === 'return' ? t.rerun : t.start);
    return true;
  });
  if (!started) fail('INVALID_STATE', t.busy);
  const run = (await getRun(s, runId))!;
  // Answers now; the run goes on in the background (kept alive by ctx.defer on Vercel).
  const done = ctx.background(async () => {
    try {
      await execute(ctx, run);
    } finally {
      ctx.active.delete(caseId);
    }
  });
  ctx.active.set(caseId, done.then(() => undefined, () => undefined));
  return { runId, status: 'running' };
}

type Step<T> = { value: T } & line.Line;

async function execute(ctx: Ctx, run: Run): Promise<void> {
  const { store } = ctx;
  const { runId, caseId, params: P } = run;
  let current = 2;
  const step = async <T>(n: number, fn: () => Step<T> | Promise<Step<T>>): Promise<T> => {
    current = n;
    await setStep(store, runId, n, { status: 'running' });
    await sleep(ctx.stepDelayMs); // also yields, so status polls are served between steps
    const t0 = performance.now();
    const r = await fn();
    await setStep(store, runId, n, { status: 'done', ms: performance.now() - t0, input: r.input, output: r.output });
    return r.value;
  };
  // One LLM client per job: the budget is synced from the store just before the call.
  const job = async () => ({ ...(await ctx.llmFor(runId)), caseId, dict: ctx.dict(caseId) });
  try {
    await sleep(0);
    const data = ctx.loadCase(caseId); // [ASM §Crit-Penalty] this case only
    if (data.case.sme_id !== caseId) throw new Error('case data does not belong to this case');
    const c = data.case;
    // [ASM §6.2-Analyze] step 2: position; the causes need the forecast window, so step 3 names them.
    const { cx, an } = await step(2, () => {
      const cx = caseContext(c, data), an = metrics(c, data, cx);
      return { value: { cx, an }, ...line.analyzeLine(data, cx, an) };
    });
    // [ASM §6.2-Forecast] [ASM §AppA-RefCash] step 3, then explainHealth [ASM §2-Q1] [ASM §2-Q2].
    const { cf, why, explained } = await step(3, async () => {
      const cf = forecast(c, ownRows(c, data.weekly), P), why = causes(c, cf, an, cx);
      const explained = await safely(job, (j) => explainHealth({ cf, an, causes: why, P }, j));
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
      const drafted = await safely(job, (j) => draftDossier(input, j));
      return { value: { reco, drafted }, ...line.recommendLine(reco, drafted?.call ?? null) };
    });
    // Same keys as evaluate() in src/steps: the run is the engine, step by step.
    const result = {
      c, P, cf, an, ctx: cx, evals, ...ranked, gate: reasons, type: reco.type, top: reco.top, vpb,
      nonLoan: reco.nonLoan, docs: reco.docs, causes: why, conditional: reco.conditional, remaining: reco.remaining,
    };
    const agent = (action: string) => store.audit({ actor: AGENT.name, role: AGENT.role, caseId, action });
    const kept = await store.tx(async () => {
      if (!(await finishRun(store, runId, { result, explanation: explained?.output ?? null, draft: drafted?.output ?? null }))) return false;
      await store.putCase(caseId, { status: 'draft', doneRunId: runId });
      await agent(T().drafted);
      return true;
    });
    if (!kept) return;
    await store.tx(async () => {
      await setStep(store, runId, 10, { status: 'pending', ...line.reviewWait() });
      await store.putCase(caseId, { status: 'pending' });
      await agent(T().sent);
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await store.tx(async () => {
      if (!(await failRun(store, runId, msg))) return; // already failed by recovery: nothing more to write
      await setStep(store, runId, current, { status: 'failed', output: T().stepFailed });
      await store.putCase(caseId, { status: run.prevStatus });
      await store.audit({ actor: AGENT.name, role: AGENT.role, caseId, action: T().runFailed(current) });
    });
  }
}

type Job = Awaited<ReturnType<Ctx['llmFor']>> & { caseId: string; dict: ReturnType<Ctx['dict']> };
/** An LLM job never blocks the run: jobs fall back to code-written sentences, and a crash here is caught too. */
async function safely<T>(job: () => Promise<Job>, fn: (j: Job) => Promise<JobResult<T>>): Promise<{ output: T; call: LlmCall } | null> {
  const j = await job();
  try {
    return await fn(j);
  } catch {
    return null;
  } finally {
    await j.flush(); // the LlmCall row is in the store before the step is marked done
  }
}

// `pnpm atom run --case SME1136`: consent and one run on a scratch store; prints the 10-step trace.
export const atom: Atom = {
  name: 'run',
  run: async ({ smeId, data, params }) => {
    const { scratch } = await import('../scratch.ts');
    const o = await scratch(data, params);
    await o.consent(smeId, { cic: true, acct: true, inv: true }, 'owner');
    const { runId } = await o.startRun(smeId, {}, 'accountant');
    await o.idle();
    const t = await o.runTrace(runId, smeId);
    await o.close();
    return { status: t.status, steps: t.steps.map((s) => `${s.step}. ${s.name} [${s.status}, ${s.ms} ms] ${s.inputSummary} → ${s.outputSummary}`), llmCalls: t.llmCalls };
  },
};
