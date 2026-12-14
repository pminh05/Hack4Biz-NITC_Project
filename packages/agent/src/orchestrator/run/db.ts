// Rows of runs, step_traces and llm_calls. A run is a snapshot: the params it used and the full result of
// steps 2–9; once approved, triggers freeze it [ASM §6.4-P1]. One caseId or runId per call [ASM §Crit-Penalty].
import { STEP_NAMES, type CaseStatus, type HealthExplanation, type DossierDraft, type LlmCall, type Params, type RunStatus } from '@biz/contracts';
import type { Evaluated } from '../../steps/index.ts';
import type { Store } from '../store/index.ts';
import type { StepTrace } from '../types.ts';

export type Run = {
  runId: string;
  caseId: string;
  status: RunStatus;
  origin: 'start' | 'return'; // started by the accountant, or rerun after the RM returned it
  prevStatus: CaseStatus; // case status to restore if the run fails
  params: Params;
  createdAt: string;
  finishedAt: string | null;
  error: string | null;
  review: 'approved' | 'returned' | null;
  approvedAt: string | null;
  approvedBy: string | null;
  rmNote: string | null; // the note as approved, frozen with the run
  type: string | null;
  need: number | null;
  topId: string | null;
};
export type Outputs = { result: Evaluated; explanation: HealthExplanation | null; draft: DossierDraft | null };

// JSON has no Infinity (the engine uses it for "no limit"); keep it so a stored result equals the engine's.
const toJson = (v: unknown) => JSON.stringify(v, (_, x) => (x === Infinity ? '∞' : x === -Infinity ? '-∞' : x));
const fromJson = <T>(s: unknown): T => JSON.parse(String(s), (_, x) => (x === '∞' ? Infinity : x === '-∞' ? -Infinity : x)) as T;

type Row = Record<string, unknown>;
const str = (v: unknown) => (v == null ? null : String(v));
const toRun = (r: Row): Run => ({
  runId: String(r.run_id), caseId: String(r.case_id), status: r.status as RunStatus, origin: r.origin as Run['origin'],
  prevStatus: r.prev_status as CaseStatus, params: fromJson<Params>(r.params), createdAt: String(r.created_at),
  finishedAt: str(r.finished_at), error: str(r.error), review: str(r.review) as Run['review'], approvedAt: str(r.approved_at),
  approvedBy: str(r.approved_by), rmNote: str(r.rm_note), type: str(r.type), need: r.need == null ? null : Number(r.need), topId: str(r.top_id),
});

export function insertRun(s: Store, r: Pick<Run, 'runId' | 'caseId' | 'origin' | 'prevStatus' | 'params'>, consentLine: string): void {
  s.run(`INSERT INTO runs (run_id, case_id, status, origin, prev_status, params, created_at) VALUES (?, ?, 'running', ?, ?, ?, ?)`,
    r.runId, r.caseId, r.origin, r.prevStatus, toJson(r.params), s.now());
  STEP_NAMES.forEach((name, i) =>
    s.run('INSERT INTO step_traces (run_id, step, name, status) VALUES (?, ?, ?, ?)', r.runId, i + 1, name, i === 0 ? 'done' : 'pending'));
  setStep(s, r.runId, 1, { status: 'done', input: 'Phạm vi: CIC, tài khoản, hóa đơn', output: consentLine });
}

export function getRun(s: Store, runId: string): Run | null {
  const r = s.one('SELECT * FROM runs WHERE run_id = ?', runId);
  return r ? toRun(r) : null;
}

export type StepPatch = { status: StepTrace['status']; ms?: number; input?: string; output?: string };
export function setStep(s: Store, runId: string, step: number, p: StepPatch): void {
  s.run(`UPDATE step_traces SET status = ?, ms = COALESCE(?, ms), input_summary = COALESCE(?, input_summary),
         output_summary = COALESCE(?, output_summary) WHERE run_id = ? AND step = ?`,
    p.status, p.ms == null ? null : Math.max(0, Math.round(p.ms)), p.input ?? null, p.output ?? null, runId, step);
}

export const steps = (s: Store, runId: string): StepTrace[] =>
  s.all('SELECT * FROM step_traces WHERE run_id = ? ORDER BY step', runId).map((r) => ({
    step: Number(r.step), name: r.name as StepTrace['name'], ms: Number(r.ms), inputSummary: String(r.input_summary),
    outputSummary: String(r.output_summary), status: r.status as StepTrace['status'],
  }));

/** false when the run is no longer "running" (failed by a restarted process): nothing is written. */
export function finishRun(s: Store, runId: string, o: Outputs): boolean {
  return Number(s.run(`UPDATE runs SET status = 'done', result_json = ?, explanation_json = ?, draft_json = ?, type = ?, need = ?, top_id = ?,
         finished_at = ? WHERE run_id = ? AND status = 'running'`,
    toJson(o.result), toJson(o.explanation), toJson(o.draft), o.result.type, o.result.cf.need, o.result.top?.id ?? null, s.now(), runId).changes) > 0;
}

export function failRun(s: Store, runId: string, error: string): void {
  s.run(`UPDATE runs SET status = 'failed', error = ?, finished_at = ? WHERE run_id = ? AND status = 'running'`, error.slice(0, 500), s.now(), runId);
}

/** The stored outputs of a finished run. */
export function outputs(s: Store, runId: string): Outputs | null {
  const r = s.one('SELECT result_json, explanation_json, draft_json FROM runs WHERE run_id = ? AND status = ?', runId, 'done');
  if (!r?.result_json) return null;
  return { result: fromJson(r.result_json), explanation: fromJson(r.explanation_json ?? 'null'), draft: fromJson(r.draft_json ?? 'null') };
}

/** Runs left "running" by a stopped process: failed, case restored. Called when the store opens. */
export function staleRuns(s: Store): Run[] {
  return s.all(`SELECT * FROM runs WHERE status = 'running'`).map(toRun);
}

export function addLlmCall(s: Store, runId: string | null, call: LlmCall): void {
  s.run('INSERT INTO llm_calls (case_id, run_id, job, cost_usd, call_json, at) VALUES (?, ?, ?, ?, ?, ?)',
    call.caseId, runId, call.job, call.costUsd, JSON.stringify(call), call.at);
}

export const llmCalls = (s: Store, runId: string): LlmCall[] =>
  s.all('SELECT call_json FROM llm_calls WHERE run_id = ? ORDER BY id', runId).map((r) => JSON.parse(String(r.call_json)) as LlmCall);

/** Spend already recorded, so the budget cap survives a restart. */
export const spentUsd = (s: Store): number => Number(s.one('SELECT COALESCE(SUM(cost_usd), 0) AS n FROM llm_calls')?.n ?? 0);
