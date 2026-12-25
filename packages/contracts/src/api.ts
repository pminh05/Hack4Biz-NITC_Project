import { z } from 'zod';
import { Attention, FileFacts, PortfolioResponse } from './attention.ts';
import { CaseSummary } from './case.ts';
import { AskAnswer, DossierDraft, HealthExplanation } from './llm.ts';
import { TracedItem, TracedNumber } from './number.ts';
import { Params, ParamsPatch } from './params.ts';
import { Role } from './role.ts';
import { CaseStatus } from './status.ts';
import { Cause, DocItem, Forecast, Gate, Metrics, NonLoanOption, ProductEval, RecoType, Scope } from './steps.ts';
import { RunStatus, RunTrace, StepTrace } from './trace.ts';

// /api/v1, per ref/prototype/canvas/Contract.dc.html. There is no disburse, sign or loan-approval
// endpoint [ASM §6.4-P2]; each request reads only the case in its path [ASM §Crit-Penalty].

export const ERROR_STATUS = {
  CONSENT_REQUIRED: 403, // [ASM §6.4-P3] no data consent yet
  AWAITING_RM: 423, // [ASM §6.4-P1] customer asks for advice the RM has not approved
  INVALID_STATE: 409, // wrong state for the action (already consented, run in progress, already approved)
  REASON_REQUIRED: 422, // return without a reason
  LLM_UNAVAILABLE: 502, // a code-written sentence is returned instead; never blocks the flow
  // Generic HTTP errors the Contract table leaves implicit:
  NOT_FOUND: 404,
  FORBIDDEN_ROLE: 403,
  INVALID_INPUT: 422, // empty text, params out of range, malformed body
  INTERNAL: 500, // a fault in the server (a bug): the message names the trace_id to look up in the log
} as const;
export type ErrorCode = keyof typeof ERROR_STATUS;
export const ErrorCode = z.enum(Object.keys(ERROR_STATUS) as [ErrorCode, ...ErrorCode[]]);
export const ApiError = z.object({
  error: z.object({ code: ErrorCode, message: z.string(), trace_id: z.string() }),
});
export type ApiError = z.infer<typeof ApiError>;

const caseId = z.string().regex(/^SME\d{4}$/);
export const CaseIdParam = z.object({ id: caseId });
export const RunIdParam = z.object({ runId: z.string().min(1) });
/** Scopes a run read to its case: a run of another case is NOT_FOUND. Required from owner and accountant. */
export const RunQuery = z.object({ caseId: caseId.optional() });

// POST /cases/{id}/consent
export const ConsentScopes = z.object({ cic: z.boolean(), acct: z.boolean(), inv: z.boolean() });
export const ConsentBody = z.object({ scopes: ConsentScopes });
// shownAt: consentAt on the demo clock (the dataset's assessment date, real time of day), ready to show.
export const ConsentResponse = z.object({ consentAt: z.iso.datetime(), scopes: ConsentScopes, shownAt: z.string().optional() });

// GET /cases/{id}/snapshot: inputs for the accountant to check, each with its source
export const SnapshotResponse = z.object({ caseId, items: z.array(TracedItem) });

// POST /cases/{id}/flags
export const FlagBody = z.object({ text: z.string().trim().min(1) });
export const FlagResponse = z.object({ flagId: z.string() });

// POST /cases/{id}/runs
export const RunBody = z.object({ submitDate: z.iso.date().optional() });
export const RunStarted = z.object({ runId: z.string(), status: CaseStatus });

// GET /runs/{runId}: ten steps, the current one, the status
export const RunView = z.object({
  runId: z.string(),
  caseId,
  status: RunStatus,
  currentStep: z.number().int().min(1).max(10).nullable(),
  steps: z.array(StepTrace),
});

/**
 * [ASM §6.2-Forecast] [ASM §6.2-Recommend] A risk the RM reads, never the reference: customers pay as late as the
 * slowest tenth of this business's paid invoices, so part of each week's inflow slips into later weeks. The factual
 * deficit, the buffer and the need stay those of B(k) [ASM §AppA-RefCash].
 */
export const LateScenario = z.object({
  /** Days later than usual: slowest tenth of paid invoices minus their mean delay. */
  extraDays: TracedNumber,
  /** Lowest end-of-week balance with the late inflows, and its week. */
  minB: TracedNumber,
  minWeek: z.number().int().nullable(),
  /** How much lower than the reference lowest balance (0 or more). */
  lower: TracedNumber,
  firstNeg: z.number().int().nullable(),
  /** First week after the lowest one back at the buffer, as the reference counts it; null if none in 26 weeks. */
  recoverWeek: z.number().int().nullable(),
  weeks: z.array(z.object({ k: z.number().int(), thu: z.number(), b: z.number() })),
});

// GET /cases/{id}/health: B(k) for 26 weeks, KPIs, causes, assumptions [ASM §6.2-Forecast]
export const HealthResponse = z.object({
  caseId,
  runId: z.string(),
  forecast: Forecast,
  metrics: Metrics,
  causes: z.array(Cause),
  kpis: z.array(TracedItem),
  /** Days of monthly operating cost the buffer covers; null without operating cost (P12 finding 27). */
  bufferDays: TracedNumber.nullable().optional(),
  /** RM only: what late customer payments would do; null for the SME side or without a paid-invoice history. */
  late: LateScenario.nullable().optional(),
  /** The common documents on file and who gets each one: the customer's "Hồ sơ" before review [ASM §AppC-N6]. */
  file: FileFacts.optional(),
  /** RM only: "Mức cần chú ý" and its reasons [ASM §AppC-N1]; null for the SME side. */
  attention: Attention.nullable().optional(),
  assumptions: z.array(z.string()),
  explanation: HealthExplanation.nullable(),
});

/** How the principal comes back: equal yearly payments (annuity), equal principal, or principal shares agreed with the bank. */
export const RepayMethod = z.enum(['equal', 'annuity', 'agreed']);
export type RepayMethod = z.infer<typeof RepayMethod>;
/** A year's cash against its payment: covered with room to spare (`safeCover`), covered with less, or not covered. */
export const RepayFit = z.enum(['ok', 'tight', 'short']);
export type RepayFit = z.infer<typeof RepayFit>;
/**
 * [ASM §2-Q3] [ASM §AppC-N3] Could the business repay the lead option's amount over several years? One schedule per
 * term and method, each year against the cash the business generates. A business assumption [ASM §5.2]: no product of
 * the catalogue runs past 365 days, and the option itself is repaid from its named source.
 */
export const RepaymentPlan = z.object({
  /** Cash over payment from which a year is `ok` (1.2 = 20% to spare). */
  safeCover: z.number(),
  /** cash[k − 1]: what year k leaves to repay new debt. */
  cash: z.array(TracedNumber),
  terms: z.array(z.object({
    years: z.number().int(),
    /** The method that fits this term; null when none covers every year. */
    suggested: RepayMethod.nullable(),
    methods: z.array(z.object({
      method: RepayMethod,
      /** The tightest year's. */
      fit: RepayFit,
      totalInterest: TracedNumber,
      rows: z.array(z.object({
        year: z.number().int(), interest: z.number(), principal: z.number(), total: TracedNumber,
        /** Cash of the year minus the payment; negative when it falls short. */
        left: z.number(),
        fit: RepayFit,
      })),
    })),
  })),
});

// GET /cases/{id}/dossier: type, top option, comparison, VPBank option, documents, non-loan plan
export const DossierResponse = z.object({
  caseId,
  runId: z.string(),
  status: CaseStatus,
  type: RecoType,
  top: ProductEval.nullable(),
  ranking: z.array(ProductEval),
  excluded: z.array(ProductEval),
  vpb: Scope,
  gate: Gate,
  nonLoan: z.array(NonLoanOption),
  docs: z.array(DocItem),
  conditional: z.array(z.string()),
  remaining: z.number(),
  kpis: z.array(TracedItem),
  // P12 finding 27, figures the plan screens show [ASM §6.4-P5]: how much less the lead option costs than the next
  // feasible one (null when it does not), and the sum of the non-loan options with an amount (null when none has one).
  cheaperBy: TracedNumber.nullable().optional(),
  nonLoanTotal: TracedNumber.nullable().optional(),
  /** Yearly repayment plan of the lead option; null when no loan is advised. */
  repayment: RepaymentPlan.nullable().optional(),
  draft: DossierDraft.nullable(),
  rmNote: z.string(),
});

// POST /cases/{id}/review. The server enforces the reason on return (REASON_REQUIRED). runId: the run the RM read;
// when it is no longer the one waiting for review the decision is INVALID_STATE [ASM §6.4-P1].
export const ReviewBody = z.object({ action: z.enum(['approve', 'return']), reason: z.string().optional(), runId: z.string().optional() });
// runId: the rerun Bizziz starts after a return, to poll with GET /runs/{runId}.
export const ReviewResponse = z.object({ status: CaseStatus, runId: z.string().optional() });

// PATCH /cases/{id}/note: every RM edit is logged [ASM §6.4-P1]
export const NoteBody = z.object({ note: z.string() });
// shownAt (here and on AuditEvent): `at` on the demo clock, the dataset's assessment date with the real time of day.
export const Edit = z.object({
  caseId,
  field: z.string(),
  before: z.string(),
  after: z.string(),
  by: z.string(),
  at: z.iso.datetime(),
  shownAt: z.string().optional(),
});

// POST /cases/{id}/ask
export const AskBody = z.object({ question: z.string().trim().min(1) });
export const AskResponse = AskAnswer.extend({ fallback: z.boolean() });

// GET, PUT /params: GET adds the defaults ("Khôi phục mặc định"), PUT returns the effect on the sample cases
export const ParamsResponse = z.object({ params: Params, defaults: Params.optional() });
export const Outcome = z.object({ type: RecoType, topId: z.string().nullable(), need: z.number() });
export const ImpactRow = z.object({ caseId, before: Outcome, after: Outcome, changed: z.boolean() });
export const ParamsUpdateResponse = z.object({ params: Params, impact: z.array(ImpactRow) });

// GET /audit: append-only log
export const AuditQuery = z.object({
  caseId: caseId.optional(),
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
});
export const AuditEvent = z.object({
  at: z.iso.datetime(),
  actor: z.string(),
  role: z.union([Role, z.literal('agent')]),
  caseId: caseId.nullable(),
  action: z.string(),
  shownAt: z.string().optional(),
});
export const AuditResponse = z.object({ events: z.array(AuditEvent) });

// GET /selftest
export const SelfTest = z.object({ id: z.string(), label: z.string(), pass: z.boolean(), detail: z.string() });
// The practice-set tiles of Ops › Tests: 50/50 cash flows, 684/684 Appendix A pairs, 1350/1350 B(k) (P05).
export const PracticeCheck = SelfTest.extend({ passed: z.number().int().min(0), total: z.number().int().min(0) });
export const SelfTestResponse = z.object({ tests: z.array(SelfTest), practice: z.array(PracticeCheck).optional() });

// Added for the demo: GET /cases, GET /runs/{runId}/trace, POST /demo/reset
export const QueueItem = CaseSummary.extend({
  status: CaseStatus,
  type: RecoType.nullable(),
  need: z.number().nullable(),
  hasFlag: z.boolean(),
  runId: z.string().nullable().default(null), // current run, so a rerun after an RM return can be followed
});
export const CasesResponse = z.object({ cases: z.array(QueueItem) });
export const DemoResetBody = z.object({ caseId: caseId.optional() });
export const DemoResetResponse = z.object({ reset: z.array(caseId) });

type Endpoint = {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH';
  path: string;
  roles: readonly Role[]; // the "Vai" column of the Contract
  summary: string; // what it does, in one line: the OpenAPI summary and the "Purpose" column of D07
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
  response: z.ZodType;
};

const SME = ['owner', 'accountant'] as const;
const ALL = ['owner', 'accountant', 'rm', 'ops'] as const;
const id = CaseIdParam;

export const ENDPOINTS = {
  consent: { method: 'POST', path: '/cases/{id}/consent', summary: 'Owner agrees to the CIC check and to reading accounts and e-invoices', roles: ['owner'], params: id, body: ConsentBody, response: ConsentResponse },
  snapshot: { method: 'GET', path: '/cases/{id}/snapshot', summary: 'The 7 input figures the accountant checks, each with its source', roles: ['accountant'], params: id, response: SnapshotResponse },
  flag: { method: 'POST', path: '/cases/{id}/flags', summary: 'Accountant flags a wrong figure for the RM; the flow goes on', roles: ['accountant'], params: id, body: FlagBody, response: FlagResponse },
  startRun: { method: 'POST', path: '/cases/{id}/runs', summary: 'Starts the analysis, steps 2 to 9, in the background', roles: ['accountant'], params: id, body: RunBody, response: RunStarted },
  run: { method: 'GET', path: '/runs/{runId}', summary: 'Progress of a run: its 10 steps and the current one', roles: [...SME, 'rm'], params: RunIdParam, query: RunQuery, response: RunView },
  health: { method: 'GET', path: '/cases/{id}/health', summary: 'Financial position and 26-week cash flow, with causes and sources', roles: [...SME, 'rm'], params: id, response: HealthResponse },
  dossier: { method: 'GET', path: '/cases/{id}/dossier', summary: 'The advice: recommendation, options, documents (SME side after RM approval)', roles: [...SME, 'rm'], params: id, response: DossierResponse },
  review: { method: 'POST', path: '/cases/{id}/review', summary: 'RM approves the advice or returns it with a reason', roles: ['rm'], params: id, body: ReviewBody, response: ReviewResponse },
  note: { method: 'PATCH', path: '/cases/{id}/note', summary: "RM's note to the customer, logged as an edit", roles: ['rm'], params: id, body: NoteBody, response: Edit },
  ask: { method: 'POST', path: '/cases/{id}/ask', summary: 'Ask Bizziz: an answer from the computed figures only', roles: [...SME, 'rm'], params: id, body: AskBody, response: AskResponse },
  getParams: { method: 'GET', path: '/params', summary: 'Current model parameters and their defaults', roles: ['ops'], response: ParamsResponse },
  putParams: { method: 'PUT', path: '/params', summary: 'Changes parameters and shows their effect on seven sample cases', roles: ['ops'], body: ParamsPatch, response: ParamsUpdateResponse },
  audit: { method: 'GET', path: '/audit', summary: 'Activity log, append-only, names masked; filter by case and date', roles: ['ops', 'rm'], query: AuditQuery, response: AuditResponse },
  selftest: { method: 'GET', path: '/selftest', summary: "Runs the engine's built-in checks and the practice-set checks", roles: ['ops'], response: SelfTestResponse },
  cases: { method: 'GET', path: '/cases', summary: "Case list: the RM's review queue and the demo's cases", roles: ALL, response: CasesResponse },
  portfolio: { method: 'GET', path: '/portfolio', summary: "The RM's customers, by how much attention each needs", roles: ['rm'], response: PortfolioResponse },
  trace: { method: 'GET', path: '/runs/{runId}/trace', summary: "A run's steps and LLM calls, names masked, for audit", roles: ['ops', 'rm'], params: RunIdParam, response: RunTrace },
  demoReset: { method: 'POST', path: '/demo/reset', summary: 'Demo only: resets one case, or every case and the parameters', roles: ALL, body: DemoResetBody, response: DemoResetResponse },
} as const satisfies Record<string, Endpoint>;
