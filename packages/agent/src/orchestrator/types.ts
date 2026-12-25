// TypeScript shapes of the @biz/contracts schemas the orchestrator returns. Derived with
// ReturnType<parse> because zod is a dependency of @biz/contracts, not of this package.
import type {
  AuditEvent as AuditEventSchema, CasesResponse as CasesSchema, ConsentResponse as ConsentSchema,
  DossierResponse as DossierSchema, Edit as EditSchema, HealthResponse as HealthSchema, ImpactRow as ImpactSchema,
  LateScenario as LateSchema,
  QueueItem as QueueSchema, RepaymentPlan as RepaymentSchema, RunTrace as RunTraceSchema, RunView as RunViewSchema, SelfTest as SelfTestSchema,
  SnapshotResponse as SnapshotSchema, StepTrace as StepTraceSchema,
} from '@biz/contracts';

type Out<S extends { parse(v: unknown): unknown }> = ReturnType<S['parse']>;

export type ConsentScopes = { cic: boolean; acct: boolean; inv: boolean };
export type Consent = Out<typeof ConsentSchema>;
export type Snapshot = Out<typeof SnapshotSchema>;
export type StepTrace = Out<typeof StepTraceSchema>;
export type RunView = Out<typeof RunViewSchema>;
export type RunTrace = Out<typeof RunTraceSchema>;
export type Health = Out<typeof HealthSchema>;
export type Late = Out<typeof LateSchema>;
export type Repayment = Out<typeof RepaymentSchema>;
export type Dossier = Out<typeof DossierSchema>;
export type Edit = Out<typeof EditSchema>;
export type AuditEvent = Out<typeof AuditEventSchema>;
export type SelfTest = Out<typeof SelfTestSchema>;
export type ImpactRow = Out<typeof ImpactSchema>;
export type QueueItem = Out<typeof QueueSchema>;
export type Cases = Out<typeof CasesSchema>;

/** The seven sample cases of the prototype: the four situations of [ASM §7] and three edge cases. */
export const SAMPLE_CASES = ['SME0009', 'SME1091', 'SME0007', 'SME1136', 'SME1123', 'SME0119', 'SME1301'] as const;
