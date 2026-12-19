// Orchestrator (P05): runs the 10 steps in order (consent → engine steps 2–9 → LLM explanations → RM review),
// traces each step, snapshots each run and keeps everything in the store (Postgres; PGlite locally). This is
// the agent seen from outside; P07 maps each method to one endpoint and each OrchestratorError to
// ERROR_STATUS[code]. Every method is async.
import { byLang, type ParamsPatch } from '@biz/contracts';
import { resolveParams } from '../../params.ts';
import { demoTime } from './clock.ts';
import { consent } from './consent/index.ts';
import { createContext, type Ctx, type OrchestratorOptions } from './context.ts';
import { actorOf, allow, fail, invalidParams, type Who } from './errors.ts';
import { flag } from './flag/index.ts';
import { currentParams, getParams, impact, paramsHistory, resetParams, restoreDefaults, setParams } from './params/index.ts';
import { note, review, type ReviewBody } from './review/index.ts';
import { recoverRuns, startRun } from './run/index.ts';
import { selftest } from './selftest/index.ts';
import type { AuditQuery } from './store/index.ts';
import type { ConsentScopes } from './types.ts';
import { askBizziz } from './view/ask.ts';
import { caseView, dossier, health, queue, runTrace, runView, snapshot } from './view/index.ts';
import { portfolio } from './view/portfolio.ts';

export { isOrchestratorError, OrchestratorError, type Actor, type Who } from './errors.ts';
export type { OrchestratorOptions } from './context.ts';
export type { CaseState, Store, StoreTarget } from './store/index.ts';
export { checkSchema, migrate, openDriver, openStore, postgresTarget, schemaVersion, SCHEMA_VERSION, storeTarget } from './store/index.ts';
export type { ReviewBody, ReviewResult, ReviewRow } from './review/index.ts';
export type { Flag } from './flag/index.ts';
export type { AskReply } from './view/ask.ts';
export type { CaseView } from './view/index.ts';
export type { PracticeCheck, SelfTestReport } from './selftest/index.ts';
export { seesAdvice } from './view/index.ts';
export { demoTime } from './clock.ts';
export { SAMPLE_CASES } from './types.ts';

const T = byLang({
  en: { busy: 'A case is being analysed; reset it once the run finishes', audit: 'Reset the case for the demo' },
  vi: { busy: 'Đang có hồ sơ chạy phân tích, chờ xong rồi đặt lại', audit: 'Đặt lại hồ sơ cho demo' },
});

/**
 * Demo bar: one case (or every case with a state) starts over; resetting every case also puts the params back
 * to their defaults, so a demo or a test run starts clean. Runs, reviews and audit stay.
 */
async function reset(ctx: Ctx, caseId: string | undefined, who: Who) {
  const a = allow('demoReset', who);
  const ids = caseId ? [caseId] : await ctx.store.caseIds();
  // A run of this process, or of another instance (the store says "running").
  const running = new Set((await ctx.store.all<{ case_id: string }>(`SELECT case_id FROM case_state WHERE status = 'running'`)).map((r) => r.case_id));
  if (ids.some((id) => ctx.active.has(id) || running.has(id))) fail('INVALID_STATE', T().busy);
  await ctx.store.tx(async () => {
    for (const id of ids) {
      await ctx.store.dropCase(id);
      await ctx.store.audit({ actor: a.name, role: a.role, caseId: id, action: T().audit });
    }
    if (!caseId) await restoreDefaults(ctx, a);
  });
  return { reset: ids };
}

/** GET /audit: newest first, each time also on the demo clock (shownAt) [ASM §Crit-DOC]. */
async function audit(ctx: Ctx, q: AuditQuery) {
  const day = (await ctx.params()).evalDate;
  return { events: (await ctx.store.auditEvents(q)).map((e) => ({ ...e, shownAt: demoTime(e.at, day) })) };
}

export async function createOrchestrator(options: OrchestratorOptions = {}) {
  const ctx = await createContext(options, currentParams);
  await recoverRuns(ctx);
  const owned = !options.store;
  return {
    /** The store (tests, ops). */
    store: ctx.store,
    consent: (caseId: string, scopes: ConsentScopes, who: Who) => consent(ctx, caseId, scopes, who),
    snapshot: (caseId: string, who: Who) => snapshot(ctx, caseId, who),
    flag: (caseId: string, text: string, who: Who) => flag(ctx, caseId, text, who),
    startRun: (caseId: string, body: { submitDate?: string } = {}, who: Who = 'accountant') => startRun(ctx, caseId, body, who),
    /** Pass caseId to refuse a run of another case (NOT_FOUND); pass who to check the endpoint's roles (the SME side must pass caseId). */
    runView: async (runId: string, caseId?: string, who?: Who) => {
      if (who) allow('run', who);
      return runView(ctx, runId, caseId, who && actorOf(who).role);
    },
    runTrace: async (runId: string, caseId?: string, who?: Who) => {
      if (who) allow('trace', who);
      return runTrace(ctx, runId, caseId);
    },
    health: (caseId: string, who: Who) => health(ctx, caseId, who),
    dossier: (caseId: string, who: Who) => dossier(ctx, caseId, who),
    review: (caseId: string, body: ReviewBody, who: Who) => review(ctx, caseId, body, who),
    note: (caseId: string, text: string, who: Who) => note(ctx, caseId, text, who),
    ask: (caseId: string, question: string, who: Who) => askBizziz(ctx, caseId, question, who),
    getParams: (who: Who = 'ops') => getParams(ctx, who),
    setParams: (patch: Record<string, unknown>, who: Who = 'ops') => setParams(ctx, patch, who),
    resetParams: (who: Who = 'ops') => resetParams(ctx, who),
    paramsHistory: () => paramsHistory(ctx.store),
    /** Advice of the seven sample cases with the defaults and with the current params (plus an optional patch). */
    impact: async (patch: ParamsPatch = {}) => {
      const current = await ctx.params();
      try {
        return await impact(ctx, resolveParams({ ...current, ...patch }));
      } catch (e) {
        return invalidParams(e);
      }
    },
    audit: async (q: AuditQuery = {}, who?: Who) => {
      if (who) allow('audit', who);
      return audit(ctx, q);
    },
    selftest: (who?: Who, opts?: { full?: boolean }) => selftest(ctx, who, opts),
    caseView: (caseId: string, who: Who) => caseView(ctx, caseId, who),
    /** GET /cases as `who` sees it: the SME side gets no advice type, need or finished run id before approval. */
    queue: async (who: Who = 'rm') => {
      allow('cases', who);
      return queue(ctx, who);
    },
    /** GET /portfolio: the RM's book with "Mức cần chú ý", most serious first [ASM §AppC-N1]. */
    portfolio: (who: Who = 'rm') => portfolio(ctx, who),
    reset: (caseId?: string, who: Who = 'ops') => reset(ctx, caseId, who),
    /** Resolves when every background run and flag classification has settled. */
    idle: () => ctx.idle(),
    /** Closes the store it opened (a store passed in options stays open). */
    close: async () => {
      if (owned) await ctx.store.close();
    },
  };
}

export type Orchestrator = Awaited<ReturnType<typeof createOrchestrator>>;
