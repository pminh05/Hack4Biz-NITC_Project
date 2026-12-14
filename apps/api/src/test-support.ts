// Test app: an orchestrator on a temporary app.sqlite, LLM in mock mode with a fetch that throws (no test
// reaches the network), no step delay, and a data reader that records which cases were read.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import { createOrchestrator, llmConfig, type Orchestrator, type OrchestratorOptions } from '@biz/agent';
import type { Role } from '@biz/contracts';
import { loadCase } from '@biz/data';
import { buildApp } from './app.ts';

export const ALL_SCOPES = { cic: true, acct: true, inv: true };
const MOCK_LLM = {
  config: { ...llmConfig({ LLM_MODE: 'mock' }), mode: 'mock' as const },
  fetch: (() => { throw new Error('network in a test'); }) as unknown as typeof fetch,
};

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH';
export type Reply = { status: number; body: any; headers: Record<string, unknown> };

type Options = {
  /** Replace orchestrator methods (e.g. a failing ask) while keeping the rest. */
  wrap?: (o: Orchestrator) => Orchestrator;
  llm?: OrchestratorOptions['llm'];
  /** Collect the Fastify log lines instead of discarding them. */
  logs?: string[];
};

export function testApp({ wrap = (o) => o, llm = MOCK_LLM, logs }: Options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'biz-p07-'));
  const reads: string[] = [];
  const orch = createOrchestrator({
    dbPath: join(dir, 'app.sqlite'), llm, stepDelayMs: 0, loadCase: (id) => (reads.push(id), loadCase(id)),
  });
  const stream = logs && new Writable({ write: (line, _enc, done) => (logs.push(String(line)), done()) });
  const app = buildApp({ orchestrator: wrap(orch), logger: stream ? { stream } : false });
  /** One request to /api/v1 as `role` (null: no X-Role header). */
  async function api(method: Method, path: string, role: Role | null, body?: unknown): Promise<Reply> {
    const res = await app.inject({
      method, url: `/api/v1${path}`,
      headers: { ...(role ? { 'x-role': role } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      ...(body !== undefined ? { payload: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    });
    return { status: res.statusCode, body: res.body ? JSON.parse(res.body) : undefined, headers: res.headers };
  }
  /** Poll GET /runs/{runId} until it leaves "running" (as the RM: the SME side must name the case). */
  async function settle(runId: string, role: Role = 'rm') {
    for (let i = 0; i < 400; i++) {
      const r = await api('GET', `/runs/${runId}`, role);
      if (r.status !== 200) throw new Error(`GET /runs/${runId} as ${role}: ${r.status} ${JSON.stringify(r.body)}`);
      if (r.body?.status !== 'running') return r;
      await new Promise((ok) => setTimeout(ok, 10));
    }
    throw new Error(`run ${runId} did not finish`);
  }
  return {
    app, orch, reads, api, settle,
    async dispose() {
      await app.close();
      await orch.idle();
      orch.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

export type TestApp = ReturnType<typeof testApp>;
