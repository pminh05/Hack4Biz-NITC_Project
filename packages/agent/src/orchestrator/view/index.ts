// Block `view`: what a screen needs, read from the store (never from the dataset, except snapshot).
// The owner and the accountant see the advice only once the RM approved it [ASM §6.4-P1]; health (Q1, Q2) is
// numbers, shown after the run. Each call reads one case [ASM §Crit-Penalty].
import { listCases } from '@biz/data';
import { Role, type Atom, type CaseStatus } from '@biz/contracts';
import { caseContext, forecast, metrics } from '../../steps/index.ts';
import { ownRows } from '../../steps/values.ts';
import { checkCase, requireConsent } from '../consent/index.ts';
import type { Ctx } from '../context.ts';
import { actorOf, allow, fail, type Who } from '../errors.ts';
import { flagsOf, type Flag } from '../flag/index.ts';
import { editsOf, lastReview, type ReviewRow } from '../review/index.ts';
import { getRun, llmCalls, outputs, steps } from '../run/db.ts';
import { runParams } from '../run/index.ts';
import type { CaseState } from '../store/index.ts';
import { SAMPLE_CASES, type Cases, type Consent, type Dossier, type Edit, type Health, type RunTrace, type RunView, type Snapshot } from '../types.ts';
import { forCustomer, isSme, neutralSteps } from './customer.ts';
import { assumptions, dossierKpis, healthKpis, snapshotItems } from './kpis.ts';

/** [ASM §6.4-P1] The RM sees the draft to review it; the SME side sees it only once approved. */
export const seesAdvice = (role: Role, status: CaseStatus) => role === 'rm' || ((role === 'owner' || role === 'accountant') && status === 'approved');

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

function findRun(ctx: Ctx, runId: string, caseId?: string) {
  const run = getRun(ctx.store, runId);
  if (!run || (caseId && run.caseId !== caseId)) fail('NOT_FOUND', 'Không có lượt chạy này');
  requireConsent(ctx, run.caseId);
  return run;
}

/**
 * GET /runs/{runId}: ten steps, the current one. Pass caseId to refuse a run of another case. The SME side must
 * name the case [ASM §Crit-Penalty], and before approval reads steps 4–9 without their content [ASM §6.4-P1].
 */
export function runView(ctx: Ctx, runId: string, caseId?: string, role?: Role): RunView {
  if (isSme(role) && !caseId) fail('INVALID_INPUT', 'Thiếu caseId: lượt chạy chỉ đọc trong hồ sơ của nó');
  const run = findRun(ctx, runId, caseId);
  const all = steps(ctx.store, runId);
  const approved = run.review === 'approved' && ctx.store.getCase(run.caseId)?.status === 'approved';
  const list = isSme(role) && !approved ? neutralSteps(all) : all;
  const now = run.status === 'running' ? list.find((s) => s.status === 'running') ?? list.find((s) => s.status === 'pending')
    : run.status === 'done' ? list.find((s) => s.step === 10 && s.status === 'pending') : undefined;
  return { runId, caseId: run.caseId, status: run.status, currentStep: now?.step ?? null, steps: list };
}

/** GET /runs/{runId}/trace: steps and LLM calls (ops, rm), and the LLM budget shared by every run. */
export function runTrace(ctx: Ctx, runId: string, caseId?: string): RunTrace {
  const run = findRun(ctx, runId, caseId);
  return {
    runId, caseId: run.caseId, status: run.status, startedAt: run.createdAt, finishedAt: run.finishedAt,
    steps: steps(ctx.store, runId), llmCalls: llmCalls(ctx.store, runId),
    budgetUsd: ctx.budget.capUsd, spentUsd: ctx.budget.spentUsd(),
  };
}

// Owner and accountant read every string through forCustomer (no internal codes, no "giải ngân") [ASM §6.4-P2].
function healthOf(ctx: Ctx, st: CaseState, role: Role): Health | null {
  const o = st.doneRunId ? outputs(ctx.store, st.doneRunId) : null;
  if (!o) return null;
  const r = o.result;
  const out = { caseId: st.caseId, runId: st.doneRunId!, forecast: r.cf, metrics: r.an, causes: r.causes, kpis: healthKpis(r), assumptions: assumptions(r), explanation: o.explanation };
  return isSme(role) ? forCustomer(out, r.cf.weeks) : out;
}

function dossierOf(ctx: Ctx, st: CaseState, role: Role): Dossier | null {
  const o = st.doneRunId ? outputs(ctx.store, st.doneRunId) : null;
  if (!o) return null;
  const r = o.result, run = getRun(ctx.store, st.doneRunId!)!;
  const out: Dossier = {
    caseId: st.caseId, runId: run.runId, status: st.status, type: r.type, top: r.top, ranking: r.eligible, excluded: r.excluded,
    vpb: r.vpb, gate: r.gate, nonLoan: r.nonLoan, docs: r.docs, conditional: r.conditional, remaining: r.remaining,
    kpis: dossierKpis(r), draft: o.draft, rmNote: run.approvedAt ? run.rmNote ?? '' : st.rmNote,
  };
  return isSme(role) ? forCustomer(out, r.cf.weeks) : out;
}

/** GET /cases/{id}/health. 404 before the first run. */
export function health(ctx: Ctx, caseId: string, who: Who): Health {
  const a = allow('health', who);
  return healthOf(ctx, requireConsent(ctx, caseId), a.role) ?? fail('NOT_FOUND', 'Chưa có kết quả phân tích');
}

/** GET /cases/{id}/dossier. Owner or accountant before approval: AWAITING_RM (423). */
export function dossier(ctx: Ctx, caseId: string, who: Who): Dossier {
  const a = allow('dossier', who);
  const st = requireConsent(ctx, caseId);
  if (!st.doneRunId) fail('NOT_FOUND', 'Chưa có hồ sơ tư vấn');
  if (!seesAdvice(a.role, st.status)) fail('AWAITING_RM', 'Lời tư vấn đang chờ chuyên viên VPBank duyệt');
  return dossierOf(ctx, st, a.role) ?? fail('NOT_FOUND', 'Chưa có hồ sơ tư vấn');
}

/** GET /cases/{id}/snapshot: the inputs the accountant checks, with current params and the case's submit date. */
export function snapshot(ctx: Ctx, caseId: string, who: Who): Snapshot {
  allow('snapshot', who);
  const st = requireConsent(ctx, caseId);
  const data = ctx.loadCase(caseId);
  const c = data.case, P = runParams(ctx, st.submitDate);
  const cx = caseContext(c, data), an = metrics(c, data, cx), cf = forecast(c, ownRows(c, data.weekly), P);
  return { caseId, items: snapshotItems(data, cx, an, cf, P) };
}

/**
 * Everything one case holds for one role, in one object. Before consent: status only, no data read. No route
 * serves it: tests, atoms and the self-test read it (the RM's flags included); the screens use the endpoints.
 */
export function caseView(ctx: Ctx, caseId: string, who: Who): CaseView {
  const role = actorOf(who).role;
  if (!Role.options.includes(role)) fail('FORBIDDEN_ROLE', `Vai không hợp lệ: ${String(role)}`);
  checkCase(ctx, caseId);
  const st = ctx.store.getCase(caseId);
  const none = { caseId, role, status: 'none' as const, consent: null, submitDate: '', run: null, health: null, dossier: null, adviceLocked: false, review: null, flags: [], edits: [] };
  if (!st || st.status === 'none' || !st.consentAt) return none;
  const sme = role === 'owner' || role === 'accountant';
  const sees = seesAdvice(role, st.status);
  return {
    caseId, role, status: st.status,
    consent: { consentAt: st.consentAt, scopes: st.scopes ?? { cic: true, acct: true, inv: true } },
    submitDate: st.submitDate,
    run: st.runId ? runView(ctx, st.runId, caseId, role) : null,
    health: role !== 'ops' ? healthOf(ctx, st, role) : null,
    dossier: sees ? dossierOf(ctx, st, role) : null,
    adviceLocked: sme && !!st.doneRunId && !sees,
    review: lastReview(ctx, caseId, st.consentAt),
    flags: role !== 'ops' ? flagsOf(ctx, caseId, st.consentAt) : [],
    edits: role === 'rm' ? editsOf(ctx, caseId, st.consentAt) : [],
  };
}

/**
 * GET /cases: the seven sample cases plus any case with a state; dataset facts only, no names. The RM queue gets
 * the advice type and need. The SME side gets them only once approved [ASM §6.4-P1], and the run id only while
 * a run is going, to follow it: the list carries every case, so nothing in it may hint at one's advice.
 */
export function queue(ctx: Ctx, who: Who = 'rm'): Cases {
  const sme = isSme(actorOf(who).role);
  const shown = new Set<string>([...SAMPLE_CASES, ...ctx.store.caseIds()]);
  const cases = listCases().filter((c) => shown.has(c.sme_id)).map((c) => {
    const st = ctx.store.getCase(c.sme_id);
    const status = st?.status ?? 'none';
    const run = st?.doneRunId && (!sme || status === 'approved') ? getRun(ctx.store, st.doneRunId) : null;
    const hasFlag = !!st?.consentAt && ctx.store.one('SELECT 1 AS n FROM flags WHERE case_id = ? AND at >= ?', c.sme_id, st.consentAt) != null;
    const runId = st?.runId && (!sme || status === 'running') ? st.runId : null;
    return { ...c, status, type: (run?.type as Cases['cases'][number]['type']) ?? null, need: run?.need ?? null, hasFlag, runId };
  });
  return { cases };
}

// `pnpm atom caseView --case SME0009`: owner and RM views of a scratch case waiting for review.
export const atom: Atom = {
  name: 'caseView',
  run: async ({ smeId, data, params }) => {
    const { scratch } = await import('../scratch.ts');
    const o = scratch(data, params);
    o.consent(smeId, { cic: true, acct: true, inv: true }, 'owner');
    o.startRun(smeId, {}, 'accountant');
    await o.idle();
    const brief = (v: CaseView) => ({ status: v.status, run: v.run?.currentStep, health: !!v.health, dossier: v.dossier?.type ?? null, adviceLocked: v.adviceLocked });
    const out = { owner: brief(o.caseView(smeId, 'owner')), rm: brief(o.caseView(smeId, 'rm')), explanation: o.caseView(smeId, 'owner').health?.explanation };
    o.close();
    return out;
  },
};
