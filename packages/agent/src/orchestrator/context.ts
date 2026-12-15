// What every block gets: the store, the one-case data reader, an LLM client per job, masking, timing.
import type { CaseData, Params } from '@biz/contracts';
import { listCases, loadCase as loadOneCase, loadEnv } from '@biz/data';
import { createBudget, createLlm, llmConfig, maskDict, type Budget, type Llm, type LlmConfig, type MaskDict } from '../llm/index.ts';
import { addLlmCall, spentUsd } from './run/db.ts';
import { openStore, type Store } from './store/index.ts';

export type OrchestratorOptions = {
  /** PGlite folder, or ':memory:'; default DATABASE_URL (Postgres) or else APP_DB_PATH. */
  dbPath?: string;
  /** An open store to use instead (a second orchestrator on the same data); it stays open on close(). */
  store?: Store;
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
  /**
   * Keeps the host alive until background work settles (a run, a flag classification). Vercel: waitUntil from
   * @vercel/functions. Default: nothing, the promise just runs (a long-lived server).
   */
  defer?: (p: Promise<unknown>) => void;
  /**
   * A "running" run whose last step is older than this is failed by recovery. Default: 0 on a PGlite store (this
   * process owns it, so any running run at open is from a stopped process); RUN_STALE_MS or 5 min on Postgres.
   */
  staleRunMs?: number;
};

export type Ctx = {
  store: Store;
  loadCase: (caseId: string) => CaseData;
  /** The case is in the dataset (case list facts only). */
  exists: (caseId: string) => boolean;
  /** An LLM client for one job, the shared budget synced from the store first; flush() writes its LlmCall rows. */
  llmFor: (runId: string | null) => Promise<{ llm: Llm; flush: () => Promise<unknown> }>;
  /** LLM_BUDGET_USD for every run of every instance, synced with the spend in the store [ASM §Crit-SD]. */
  budget: Budget;
  syncBudget: () => Promise<void>;
  dict: (caseId: string) => MaskDict;
  stepDelayMs: number;
  autoRerun: boolean;
  staleMs: number;
  /** Runs in flight in this process, by caseId. */
  active: Map<string, Promise<void>>;
  /** Start background work outside any transaction and keep it (idle(), defer) until it settles. */
  background: (fn: () => Promise<unknown>) => Promise<unknown>;
  idle: () => Promise<void>;
  /** Current parameters (params block). */
  params: () => Promise<Params>;
};

const num = (v: unknown, fallback: number) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : fallback);

export async function createContext(o: OrchestratorOptions, params: (store: Store) => Promise<Params>): Promise<Ctx> {
  loadEnv();
  const store = o.store ?? (await openStore(o.dbPath));
  const config = o.llm?.config ?? llmConfig();
  const dicts = new Map<string, MaskDict>();
  const pending = new Set<Promise<unknown>>();
  const delay = o.stepDelayMs ?? num(process.env.RUN_STEP_DELAY_MS, 0);
  const budget = createBudget(config.budgetUsd, await spentUsd(store));
  const syncBudget = async () => budget.sync(await spentUsd(store));
  let known: Set<string> | undefined;
  const track = (p: Promise<unknown>) => {
    const q = p.catch(() => undefined).finally(() => pending.delete(q));
    pending.add(q);
    o.defer?.(q);
  };
  return {
    store,
    loadCase: o.loadCase ?? loadOneCase,
    exists: (caseId) => (known ??= new Set(listCases().map((c) => c.sme_id))).has(caseId),
    async llmFor(runId) {
      await syncBudget();
      const writes: Promise<unknown>[] = [];
      const llm = createLlm({
        config, budget, ...(o.llm?.fetch ? { fetch: o.llm.fetch } : {}),
        onCall: (call) => {
          const w = addLlmCall(store, runId, call);
          w.catch(() => undefined); // handled: flush() rethrows it
          writes.push(w);
        },
      });
      return { llm, flush: () => Promise.all(writes) };
    },
    budget,
    syncBudget,
    dict: (caseId) => dicts.get(caseId) ?? dicts.set(caseId, (o.maskDict ?? maskDict)(caseId)).get(caseId)!,
    stepDelayMs: Number.isFinite(delay) && delay > 0 ? delay : 0,
    autoRerun: o.autoRerun ?? true,
    staleMs: o.staleRunMs ?? (store.shared ? num(process.env.RUN_STALE_MS, 5 * 60_000) : 0),
    active: new Map(),
    background(fn) {
      const p = store.detach(fn);
      track(p);
      return p;
    },
    async idle() {
      while (pending.size) await Promise.all([...pending]);
    },
    params: () => params(store),
  };
}
