// Block `view`: what a screen needs, read from the store (never from the dataset, except snapshot).
// The owner and the accountant see the advice only once the RM approved it [ASM §6.4-P1]; health (Q1, Q2) is
// numbers, shown after the run. Each call reads one case [ASM §Crit-Penalty].
import { listCases } from '@biz/data';
import { byLang, Role, type Atom, type CaseStatus } from '@biz/contracts';
import { attention } from '../../attention/index.ts';
import { caseContext, forecast, isCommon, metrics } from '../../steps/index.ts';
import { ownRows } from '../../steps/values.ts';
import { checkCase, requireConsent } from '../consent/index.ts';
import type { Ctx } from '../context.ts';
import { actorOf, allow, fail, type Who } from '../errors.ts';
import { flagsOf, type Flag } from '../flag/index.ts';
import { editsOf, lastReview, type ReviewRow } from '../review/index.ts';
import { getRun, llmCalls, outputs, steps } from '../run/db.ts';
import { recoverSoon, runParams } from '../run/index.ts';
import type { CaseState } from '../store/index.ts';
import { SAMPLE_CASES, type Cases, type Consent, type Dossier, type Edit, type Health, type RunTrace, type RunView, type Snapshot } from '../types.ts';
import { forCustomer, isSme, neutralSteps } from './customer.ts';
import { bufferDays, cheaperBy, nonLoanTotal } from './figures.ts';
import { lateScenario } from './late.ts';
import { repaymentPlan } from './repayment.ts';
import { assumptions, dossierKpis, healthKpis, snapshotItems } from './kpis.ts';

/** [ASM §6.4-P1] The RM sees the draft to review it; the SME side sees it only once approved. */
export const seesAdvice = (role: Role, status: CaseStatus) => role === 'rm' || ((role === 'owner' || role === 'accountant') && status === 'approved');

const T = byLang({
  en: {
    noRun: 'There is no such run',
    noCaseId: 'caseId is missing: a run is read only within its own case',
    noHealth: 'There is no analysis result yet',
    noDossier: 'There is no advice file yet',
    awaiting: 'The advice is waiting for your VPBank relationship manager to review it',
    badRole: (r: string) => `Invalid role: ${r}`,
  },
  vi: {
    noRun: 'Không có lượt chạy này',
    noCaseId: 'Thiếu caseId: lượt chạy chỉ đọc trong hồ sơ của nó',
    noHealth: 'Chưa có kết quả phân tích',
    noDossier: 'Chưa có hồ sơ tư vấn',
    awaiting: 'Lời tư vấn đang chờ chuyên viên VPBank duyệt',
    badRole: (r: string) => `Vai không hợp lệ: ${r}`,
  },
});

export type CaseView = {
  caseId: string;
  role: Role;
  status: CaseStatus;
  consent: Consent | null;
  submitDate: string; // '' = days counted from the assessment date
  run: RunView | null; // latest run: progress for the "analyzing" screen
  health: Health | null; // owner, accountant, rm, after a run
  dossier: Dossier | null; // rm after a run; owner and accountant only when approved
  adviceLocked: boolean; // a dossier exists that this role may not see yet
  review: ReviewRow | null; // last RM decision (reason shown while Bizziz reruns)
  flags: Flag[]; // owner, accountant, rm
  edits: Edit[]; // rm only
};

async function findRun(ctx: Ctx, runId: string, caseId?: string) {
  const run = await getRun(ctx.store, runId);
  if (!run || (caseId && run.caseId !== caseId)) fail('NOT_FOUND', T().noRun);
  await requireConsent(ctx, run.caseId);
  return run;
}

/**
 * GET /runs/{runId}: ten steps, the current one. Pass caseId to refuse a run of another case. The SME side must
 * name the case [ASM §Crit-Penalty], and before approval reads steps 4–9 without their content [ASM §6.4-P1].
 */
export async function runView(ctx: Ctx, runId: string, caseId?: string, role?: Role): Promise<RunView> {
  if (isSme(role) && !caseId) fail('INVALID_INPUT', T().noCaseId);
  await recoverSoon(ctx); // the screen polls this: a run stopped on another instance does not spin forever
  const run = await findRun(ctx, runId, caseId);
  const all = await steps(ctx.store, runId);
  const approved = run.review === 'approved' && (await ctx.store.getCase(run.caseId))?.status === 'approved';
  const list = isSme(role) && !approved ? neutralSteps(all) : all;
  const now = run.status === 'running' ? list.find((s) => s.status === 'running') ?? list.find((s) => s.status === 'pending')
    : run.status === 'done' ? list.find((s) => s.step === 10 && s.status === 'pending') : undefined;
  return { runId, caseId: run.caseId, status: run.status, currentStep: now?.step ?? null, steps: list };
}

/** GET /runs/{runId}/trace: steps and LLM calls (ops, rm), and the LLM budget shared by every run. */
export async function runTrace(ctx: Ctx, runId: string, caseId?: string): Promise<RunTrace> {
  const run = await findRun(ctx, runId, caseId);
  await ctx.syncBudget(); // the spend of every instance
  return {
    runId, caseId: run.caseId, status: run.status, startedAt: run.createdAt, finishedAt: run.finishedAt,
    steps: await steps(ctx.store, runId), llmCalls: await llmCalls(ctx.store, runId),
    budgetUsd: ctx.budget.capUsd, spentUsd: ctx.budget.spentUsd(),
  };
}

// Owner and accountant read every string through forCustomer (no internal codes, no "giải ngân") [ASM §6.4-P2].
async function healthOf(ctx: Ctx, st: CaseState, role: Role): Promise<Health | null> {
  const o = st.doneRunId ? await outputs(ctx.store, st.doneRunId) : null;
  if (!o) return null;
  const r = o.result;
  // [ASM §AppC-N6] the common documents on file, each with who gets it: the customer's file before review.
  const common = r.docs.filter(isCommon);
  const out = {
    caseId: st.caseId, runId: st.doneRunId!, forecast: r.cf, metrics: r.an, causes: r.causes, kpis: healthKpis(r), bufferDays: bufferDays(r),
    file: { docs: common }, assumptions: assumptions(r), explanation: o.explanation,
  };
  // The late-payment scenario and the attention level are the RM's reading, not the customer's figures.
  if (isSme(role)) return forCustomer({ ...out, late: null, attention: null }, r.cf.weeks);
  const late = lateScenario(r);
  const P = await ctx.params();
  const docs = { have: common.filter((d) => d.have).length, total: common.length };
  const level = attention({ c: r.c, cf: r.cf, P: { evalDate: r.P.evalDate, callDays: P.callDays, watchDays: P.watchDays }, docs, run: { an: r.an, late } });
  return { ...out, late, attention: level };
}

async function dossierOf(ctx: Ctx, st: CaseState, role: Role): Promise<Dossier | null> {
  const o = st.doneRunId ? await outputs(ctx.store, st.doneRunId) : null;
  if (!o) return null;
  const r = o.result, run = (await getRun(ctx.store, st.doneRunId!))!;
  const out: Dossier = {
    caseId: st.caseId, runId: run.runId, status: st.status, type: r.type, top: r.top, ranking: r.eligible, excluded: r.excluded,
    vpb: r.vpb, gate: r.gate, nonLoan: r.nonLoan, docs: r.docs, conditional: r.conditional, remaining: r.remaining,
    kpis: dossierKpis(r), cheaperBy: cheaperBy(r), nonLoanTotal: nonLoanTotal(r), repayment: repaymentPlan(r), draft: o.draft, rmNote: run.approvedAt ? run.rmNote ?? '' : st.rmNote,
  };
  return isSme(role) ? forCustomer(out, r.cf.weeks) : out;
}

/** GET /cases/{id}/health. 404 before the first run. */
export async function health(ctx: Ctx, caseId: string, who: Who): Promise<Health> {
  const a = allow('health', who);
  return (await healthOf(ctx, await requireConsent(ctx, caseId), a.role)) ?? fail('NOT_FOUND', T().noHealth);
}

/** GET /cases/{id}/dossier. Owner or accountant before approval: AWAITING_RM (423). */
export async function dossier(ctx: Ctx, caseId: string, who: Who): Promise<Dossier> {
  const a = allow('dossier', who);
  const st = await requireConsent(ctx, caseId);
  if (!st.doneRunId) fail('NOT_FOUND', T().noDossier);
  if (!seesAdvice(a.role, st.status)) fail('AWAITING_RM', T().awaiting);
  return (await dossierOf(ctx, st, a.role)) ?? fail('NOT_FOUND', T().noDossier);
}

/** GET /cases/{id}/snapshot: the inputs the accountant checks, with current params and the case's submit date. */
export async function snapshot(ctx: Ctx, caseId: string, who: Who): Promise<Snapshot> {
  allow('snapshot', who);
  const st = await requireConsent(ctx, caseId);
  const P = await runParams(ctx, st.submitDate);
  const data = ctx.loadCase(caseId);
  const c = data.case;
  const cx = caseContext(c, data), an = metrics(c, data, cx), cf = forecast(c, ownRows(c, data.weekly), P);
  return { caseId, items: snapshotItems(data, cx, an, cf, P) };
}

/**
 * Everything one case holds for one role, in one object. Before consent: status only, no data read. No route
 * serves it: tests, atoms and the self-test read it (the RM's flags included); the screens use the endpoints.
 */
export async function caseView(ctx: Ctx, caseId: string, who: Who): Promise<CaseView> {
  const role = actorOf(who).role;
  if (!Role.options.includes(role)) fail('FORBIDDEN_ROLE', T().badRole(String(role)));
  checkCase(ctx, caseId);
  const st = await ctx.store.getCase(caseId);
  const none = { caseId, role, status: 'none' as const, consent: null, submitDate: '', run: null, health: null, dossier: null, adviceLocked: false, review: null, flags: [], edits: [] };
  if (!st || st.status === 'none' || !st.consentAt) return none;
  const sme = role === 'owner' || role === 'accountant';
  const sees = seesAdvice(role, st.status);
  return {
    caseId, role, status: st.status,
    consent: { consentAt: st.consentAt, scopes: st.scopes ?? { cic: true, acct: true, inv: true } },
    submitDate: st.submitDate,
    run: st.runId ? await runView(ctx, st.runId, caseId, role) : null,
    health: role !== 'ops' ? await healthOf(ctx, st, role) : null,
    dossier: sees ? await dossierOf(ctx, st, role) : null,
    adviceLocked: sme && !!st.doneRunId && !sees,
    review: await lastReview(ctx, caseId, st.consentAt),
    flags: role !== 'ops' ? await flagsOf(ctx, caseId, st.consentAt) : [],
    edits: role === 'rm' ? await editsOf(ctx, caseId, st.consentAt) : [],
  };
}

/**
 * GET /cases: the seven sample cases plus any case with a state; dataset facts only, no names. The RM queue gets
 * the advice type and need. The SME side never does, not even once approved (P12 finding 24): the list carries
 * every case and has no caller's case, so it would show other cases' conclusions; an approved owner reads the
 * dossier [ASM §6.4-P1] [ASM §Crit-Penalty]. The run id only while a run is going, to follow it.
 */
export async function queue(ctx: Ctx, who: Who = 'rm'): Promise<Cases> {
  const sme = isSme(actorOf(who).role);
  const shown = new Set<string>([...SAMPLE_CASES, ...(await ctx.store.caseIds())]);
  const cases = await Promise.all(listCases().filter((c) => shown.has(c.sme_id)).map(async (c) => {
    const st = await ctx.store.getCase(c.sme_id);
    const status = st?.status ?? 'none';
    const run = st?.doneRunId && !sme ? await getRun(ctx.store, st.doneRunId) : null;
    const hasFlag = !!st?.consentAt && (await ctx.store.one('SELECT 1 AS n FROM flags WHERE case_id = ? AND at >= ?', c.sme_id, st.consentAt)) != null;
    const runId = st?.runId && (!sme || status === 'running') ? st.runId : null;
    return { ...c, status, type: (run?.type as Cases['cases'][number]['type']) ?? null, need: run?.need ?? null, hasFlag, runId };
  }));
  return { cases };
}

// `pnpm atom caseView --case SME0009`: owner and RM views of a scratch case waiting for review.
export const atom: Atom = {
  name: 'caseView',
  run: async ({ smeId, data, params }) => {
    const { scratch } = await import('../scratch.ts');
    const o = await scratch(data, params);
    await o.consent(smeId, { cic: true, acct: true, inv: true }, 'owner');
    await o.startRun(smeId, {}, 'accountant');
    await o.idle();
    const brief = (v: CaseView) => ({ status: v.status, run: v.run?.currentStep, health: !!v.health, dossier: v.dossier?.type ?? null, adviceLocked: v.adviceLocked });
    const owner = await o.caseView(smeId, 'owner');
    const out = { owner: brief(owner), rm: brief(await o.caseView(smeId, 'rm')), explanation: owner.health?.explanation };
    await o.close();
    return out;
  },
};
