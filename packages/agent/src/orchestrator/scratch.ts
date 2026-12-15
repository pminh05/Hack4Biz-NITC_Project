// Scratch orchestrators for atoms and selftest: in-memory store (PGlite), LLM in mock mode, no step delay.
import type { CaseData, ParamsPatch } from '@biz/contracts';
import { loadCase } from '@biz/data';
import { llmConfig } from '../llm/index.ts';
import type { Ctx } from './context.ts';
import { createOrchestrator } from './index.ts';

const mock = () => ({ config: { ...llmConfig(), mode: 'mock' as const } });

/** A scratch orchestrator; `data` answers for its own case, any other case is read from the dataset. */
export async function scratch(data?: CaseData, patch: ParamsPatch = {}) {
  const o = await createOrchestrator({
    dbPath: ':memory:', llm: mock(), stepDelayMs: 0,
    loadCase: (id) => (data && id === data.case.sme_id ? data : loadCase(id)),
  });
  if (Object.keys(patch).length) await o.setParams(patch, 'ops');
  return o;
}

/** A scratch orchestrator on the same data reader and masking as a running one. */
export const scratchFrom = (ctx: Ctx) =>
  createOrchestrator({ dbPath: ':memory:', llm: mock(), stepDelayMs: 0, loadCase: ctx.loadCase, maskDict: ctx.dict, autoRerun: true });
