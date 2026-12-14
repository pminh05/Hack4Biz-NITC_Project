// What every block gets: the store, the one-case data reader, an LLM client per run, masking, timing.
import type { CaseData, LlmCall, Params } from '@biz/contracts';
import { listCases, loadCase as loadOneCase, loadEnv } from '@biz/data';
import { createBudget, createLlm, llmConfig, maskDict, type Budget, type Llm, type LlmConfig, type MaskDict } from '../llm/index.ts';
import { addLlmCall, spentUsd } from './run/db.ts';
import { openStore, type Store } from './store/index.ts';

export type OrchestratorOptions = {
  /** app.sqlite path; default APP_DB_PATH. ':memory:' for a scratch store. */
  dbPath?: string;
  /** Reads ONE case [ASM §Crit-Penalty]; default @biz/data loadCase. Tests pass a spy. */
  loadCase?: (caseId: string) => CaseData;
  /** LLM settings; default from .env (LLM_MODE=mock: code-written sentences, no network). */
  llm?: { config?: LlmConfig; fetch?: typeof fetch };
  /** Masking dictionary of one case; default maskDict (reads that case's names in the dataset). */
  maskDict?: (caseId: string) => MaskDict;
  /** Pause before each step so the "analyzing" screen shows progress; default RUN_STEP_DELAY_MS or 0. */
  stepDelayMs?: number;
  /** After the RM returns a case, rerun it at once (default true) [ASM §6.4-P1]. */
  autoRerun?: boolean;
};

export type Ctx = {
  store: Store;
  loadCase: (caseId: string) => CaseData;
  /** The case is in the dataset (case list facts only). */
  exists: (caseId: string) => boolean;
  llmFor: (runId: string | null) => Llm;
  /** LLM_BUDGET_USD for every run of the process, seeded with the spend in the store [ASM §Crit-SD]. */
  budget: Budget;
  dict: (caseId: string) => MaskDict;
  stepDelayMs: number;
  autoRerun: boolean;
  /** Runs in flight, by caseId. */
  active: Map<string, Promise<void>>;
  /** Keep a background promise (run, flag classification) until it settles. */
  track: (p: Promise<unknown>) => void;
  idle: () => Promise<void>;
  /** Current parameters (params block); set by the orchestrator once that block exists. */
  params: () => Params;
};

export function createContext(o: OrchestratorOptions, params: (store: Store) => Params): Ctx {
  loadEnv();
  const store = openStore(o.dbPath);
  const config = o.llm?.config ?? llmConfig();
  const dicts = new Map<string, MaskDict>();
  const pending = new Set<Promise<unknown>>();
  const delay = o.stepDelayMs ?? Number(process.env.RUN_STEP_DELAY_MS ?? 0);
  const budget = createBudget(config.budgetUsd, spentUsd(store));
  let known: Set<string> | undefined;
  return {
    store,
    loadCase: o.loadCase ?? loadOneCase,
    exists: (caseId) => (known ??= new Set(listCases().map((c) => c.sme_id))).has(caseId),
    llmFor: (runId) =>
      createLlm({
        config,
        ...(o.llm?.fetch ? { fetch: o.llm.fetch } : {}),
        budget,
        onCall: (call: LlmCall) => addLlmCall(store, runId, call),
      }),
    budget,
    dict: (caseId) => dicts.get(caseId) ?? dicts.set(caseId, (o.maskDict ?? maskDict)(caseId)).get(caseId)!,
    stepDelayMs: Number.isFinite(delay) && delay > 0 ? delay : 0,
    autoRerun: o.autoRerun ?? true,
    active: new Map(),
    track(p) {
      const q = p.catch(() => undefined).finally(() => pending.delete(q));
      pending.add(q);
    },
    async idle() {
      while (pending.size) await Promise.all([...pending]);
    },
    params: () => params(store),
  };
}
