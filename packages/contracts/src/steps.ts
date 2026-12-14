import { z } from 'zod';
import { ApRow, ArRow, CaseRow, Collateral, OrderRow } from './case.ts';
import { Params, Weights } from './params.ts';
import { TracedNumber } from './number.ts';

// Figures the customer sees, each with its source and formula. [ASM §6.4-P5]
const Traced = z.record(z.string(), TracedNumber).optional();

// Outputs of agent steps 2–9. Shapes and key names are those of `evaluate` in
// ref/prototype/engine_body.js, checked against its real output on the sample cases.

const int = z.number().int();
const date = z.iso.date();
const dateOrEmpty = z.union([date, z.literal('')]);
/** The prototype uses Infinity for "no limit" (unsecured: no funding source needed); JSON turns it into null. */
const limit = z.preprocess((v) => (v === Infinity ? null : v), z.number().nullable());

export const RecoType = z.enum(['borrow', 'partial', 'not_eligible', 'no_borrow', 'none', 'none_thin']);
export type RecoType = z.infer<typeof RecoType>;

// [ASM §AppA] the ten binding conditions.
export const FailCode = z.enum([
  '§AppA-1', '§AppA-2', '§AppA-3', '§AppA-4', '§AppA-5', '§AppA-6', '§AppA-7', '§AppA-8', '§AppA-9', '§AppA-10',
]);
export const Fail = z.object({ code: FailCode, text: z.string() });
export type Fail = z.infer<typeof Fail>;

// Step 3 [ASM §AppA-RefCash] B(k) = B(k-1) + thu(k) - chi(k); [ASM §6.2-Forecast] deficit apart from buffer.
export const Week = z.object({
  k: int, start: date, end: date, thu: z.number(), chi: z.number(), b: z.number(), fileB: z.number(),
});
export const Forecast = z.object({
  traced: Traced,
  b0: z.number(),
  weeks: z.array(Week),
  minB: z.number(),
  minWeek: int.nullable(),
  firstNeg: int.nullable(),
  lastNeg: int.nullable(),
  negWeeks: int,
  opex: z.number(),
  buffer: z.number(),
  deficit: z.number(),
  need: z.number(),
  thinWeeks: z.array(int),
  status: z.enum(['deficit', 'thin', 'ok']),
  critical: dateOrEmpty,
  criticalSrc: z.string(),
  criticalAssumed: z.boolean(),
  recoverWeek: int.nullable(),
  returnsPositive: z.boolean(),
  fileMatch: z.boolean(),
});
export type Forecast = z.infer<typeof Forecast>;

// Step 2 [ASM §6.2-Analyze] indicators and named causes with evidence.
export const CaseContext = z.object({
  ar: z.array(ArRow), ap: z.array(ApRow), so: z.array(OrderRow), arOpen: z.array(ArRow), apOpen: z.array(ApRow),
  conf: ArRow.nullable(), order: OrderRow.nullable(), exp: ArRow.nullable(),
});
export const Metrics = z.object({
  traced: Traced,
  gm: z.number(), opexR: z.number(), structural: z.boolean(), rev12: z.number(), cogs12: z.number(),
  arOpen: z.number(), arOver: z.number(), apOpen: z.number(), apOver: z.number(),
  dso: z.number().nullable(), dpo: z.number().nullable(), cic: int, overdue: z.boolean(), debt: z.number(),
  limitTotal: z.number(), unused: z.number(), limitUsed: z.number().nullable(), limitRate: z.number(),
  collateral: Collateral, collateralValue: z.number(), topCust: z.string().nullable(), topShare: z.number(),
  lossOrders: z.array(OrderRow),
  months: z.array(z.object({ m: z.string(), rev: z.number(), cogs: z.number(), opex: z.number(), ebitda: z.number() })),
});
export const Cause = z.object({ k: z.string(), ev: z.string(), src: z.string() });
export const Analysis = z.object({ ctx: CaseContext, an: Metrics, causes: z.array(Cause) });
export type Analysis = z.infer<typeof Analysis>;

// Step 4 [ASM §AppA] [ASM §5.2] per product: every failing condition, no score can offset one.
export const Eligibility = z.array(z.object({ id: z.string(), eligible: z.boolean(), fails: z.array(Fail) }));
export type Eligibility = z.infer<typeof Eligibility>;

// Step 5 [ASM §6.2-Evaluate] amount, cost, timing and tenor of each product for this need.
// [ASM §6.2-Recommend] repay names the receivable, order or harvest and its date.
export const Repay = z.object({ date, name: z.string(), src: z.string() });
export const ProductEval = z.object({
  traced: Traced,
  id: z.string(), name: z.string(), provider: z.string(), group: z.string(), isVPB: z.boolean(),
  eligible: z.boolean(), fails: z.array(Fail), feasible: z.boolean(), why: z.array(z.string()),
  src: z.object({ value: limit, vSrc: z.string(), repay: Repay.nullable() }),
  disb: date, onTime: z.boolean(), latestSubmit: dateOrEmpty, useDays: int.nullable(), tenor: int, tenorOk: z.boolean(),
  cap: z.number(), capSrc: z.string(), adv: z.number(), srcCap: limit, amount: z.number(), cover: z.number(),
  rate: z.number(), rateBasis: z.string(), rateHow: z.string(),
  fee: z.number(), interest: z.number().nullable(), feeAmt: z.number(), cost: z.number().nullable(),
  speed: int, collateral: z.string(), score: z.number(), urgent: z.boolean(), weights: Weights,
});
export type ProductEval = z.infer<typeof ProductEval>;
export const Feasibility = z.array(ProductEval);
export type Feasibility = z.infer<typeof Feasibility>;

// Step 6: on-time first, then score, then cost, then speed.
export const Ranking = z.object({
  eligible: z.array(ProductEval), excluded: z.array(ProductEval),
  feasible: z.array(ProductEval), notFeasible: z.array(ProductEval),
});
export type Ranking = z.infer<typeof Ranking>;

// Step 7 [ASM §2-Q4] [ASM §7-S3] structural loss, no repayment source, funding a loss order.
export const GateReason = z.object({ k: z.string(), ev: z.string() });
export const Gate = z.array(GateReason);
export type Gate = z.infer<typeof Gate>;

// Step 8 [ASM §6.3] closest VPBank option for market cases, or the condition blocking it.
export const Scope = z
  .discriminatedUnion('status', [
    z.object({ status: z.literal('eligible'), e: ProductEval, lead: ProductEval, better: z.array(z.string()) }),
    z.object({ status: z.literal('blocked'), e: ProductEval, lead: ProductEval, blockers: z.array(Fail) }),
  ])
  .nullable();
export type Scope = z.infer<typeof Scope>;

// Step 9 [ASM §6.2-Recommend] [ASM §5.1] non-loan options need customer confirmation.
export const NonLoanOption = z.object({
  k: z.string(), amount: z.number().nullable(), detail: z.string(), src: z.string(), confirm: z.string(),
});
// [ASM §AppC-N6] each document says who can get it.
export const DocItem = z.object({ name: z.string(), have: z.boolean(), who: z.string(), kind: z.string(), src: z.string() });
export const Recommendation = z.object({
  type: RecoType,
  top: ProductEval.nullable(),
  remaining: z.number(),
  nonLoan: z.array(NonLoanOption),
  docs: z.array(DocItem),
  conditional: z.array(z.string()),
});
export type Recommendation = z.infer<typeof Recommendation>;

/** The whole `evaluate` result: case, params and steps 2–9 under their prototype keys. */
export const Evaluation = z.object({
  c: CaseRow,
  P: Params,
  cf: Forecast,
  ...Analysis.shape,
  evals: Feasibility,
  ...Ranking.shape,
  gate: Gate,
  vpb: Scope,
  ...Recommendation.shape,
});
export type Evaluation = z.infer<typeof Evaluation>;
