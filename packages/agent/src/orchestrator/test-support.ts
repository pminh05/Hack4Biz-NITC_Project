// Test helpers: an orchestrator on a temporary app.sqlite file, LLM in mock mode (a fetch that throws, so
// no test can reach the network), and a data reader that records which cases were read.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CaseData } from '@biz/contracts';
import { loadCase } from '@biz/data';
import { llmConfig } from '../llm/index.ts';
import { createOrchestrator, type Orchestrator, type OrchestratorOptions } from './index.ts';

export const ALL_SCOPES = { cic: true, acct: true, inv: true };
export const MOCK_LLM = {
  config: { ...llmConfig({ LLM_MODE: 'mock' }), mode: 'mock' as const },
  fetch: (() => { throw new Error('network in a test'); }) as unknown as typeof fetch,
};

export type TestOrch = Orchestrator & { reads: string[]; path: string; dispose(): Promise<void> };

/** A fresh orchestrator on a temp file. `reads` lists every caseId passed to loadCase. */
export function testOrch(o: OrchestratorOptions = {}): TestOrch {
  const dir = mkdtempSync(join(tmpdir(), 'biz-p05-'));
  const path = join(dir, 'app.sqlite');
  const reads: string[] = [];
  const read = (id: string): CaseData => (reads.push(id), loadCase(id));
  const orch = createOrchestrator({ dbPath: path, llm: MOCK_LLM, stepDelayMs: 0, loadCase: read, ...o });
  return Object.assign(orch, {
    reads, path,
    async dispose() {
      await orch.idle();
      orch.close();
      rmSync(dir, { recursive: true, force: true });
    },
  });
}

/** Error code thrown by f (sync or async), or 'ok'. */
export async function codeOf(f: () => unknown): Promise<string> {
  try {
    await f();
    return 'ok';
  } catch (e) {
    return (e as { code?: string }).code ?? String(e);
  }
}

/** Consent, start a run, wait for it: the case is pending review. Returns the runId. */
export async function toPending(o: Orchestrator, caseId: string): Promise<string> {
  o.consent(caseId, ALL_SCOPES, 'owner');
  const { runId } = o.startRun(caseId, {}, 'accountant');
  await o.idle();
  return runId;
}
