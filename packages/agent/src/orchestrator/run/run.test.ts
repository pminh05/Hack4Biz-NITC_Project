import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkBanned, checkCodes } from '../../llm/index.ts';
import { loadCase } from '@biz/data';
import { afterEach, describe, expect, it } from 'vitest';
import { createOrchestrator } from '../index.ts';
import { ALL_SCOPES, codeOf, MOCK_LLM, testOrch, type TestOrch } from '../test-support.ts';
import { atom } from './index.ts';

let o!: TestOrch;
afterEach(async () => {
  await o?.dispose();
  o = undefined as unknown as TestOrch; // each test makes its own
});

describe('run, steps 2–9 [ASM §6.2] [ASM §6.4-P5]', () => {
  it('a second start while running is INVALID_STATE (409); the steps advance one by one', async () => {
    o = await testOrch({ stepDelayMs: 15 });
    await o.consent('SME0009', ALL_SCOPES, 'owner');
    const { runId } = await o.startRun('SME0009', {}, 'accountant');
    expect(await codeOf(() => o.startRun('SME0009', {}, 'accountant'))).toBe('INVALID_STATE');
    const seen = new Set<number | null>();
    while ((await o.runView(runId)).status === 'running') {
      seen.add((await o.runView(runId)).currentStep);
      await new Promise((r) => setTimeout(r, 5));
    }
    expect([...seen].filter((x) => x != null).length).toBeGreaterThanOrEqual(4);
    expect((await o.runView(runId)).currentStep).toBe(10); // waiting for the RM
  });

  it('step lines are plain, masked text a screen may show (no banned words, no internal codes)', async () => {
    o = await testOrch();
    for (const id of ['SME0009', 'SME0007', 'SME1123', 'SME0119']) {
      await o.consent(id, ALL_SCOPES, 'owner');
      const { runId } = await o.startRun(id, {}, 'accountant');
      await o.idle();
      const text = (await o.runView(runId)).steps.map((s) => `${s.inputSummary} ${s.outputSummary}`).join('\n');
      expect(checkBanned(text)).toEqual([]);
      expect(checkCodes(text)).toEqual([]);
    }
  });

  it('the submission date goes into the run params; out of range is INVALID_INPUT (422)', async () => {
    o = await testOrch();
    await o.consent('SME1136', ALL_SCOPES, 'owner');
    expect(await codeOf(() => o.startRun('SME1136', { submitDate: '2026-11-01' }, 'accountant'))).toBe('INVALID_INPUT');
    const { runId } = await o.startRun('SME1136', { submitDate: '2026-12-15' }, 'accountant');
    await o.idle();
    expect((await o.caseView('SME1136', 'accountant')).submitDate).toBe('2026-12-15');
    expect((await o.runView(runId)).status).toBe('done');
    expect((await o.health('SME1136', 'accountant')).assumptions.at(-1)).toContain('15/12/2026');
  });

  it('an LLM that fails never blocks: code-written sentences, the error recorded', async () => {
    const down = { config: { ...MOCK_LLM.config, mode: 'live' as const, apiKey: 'test-key-not-real', models: ['x/y'] },
      fetch: (async () => new Response('{"error":{"message":"down"}}', { status: 503 })) as typeof fetch };
    o = await testOrch({ llm: down });
    await o.consent('SME0009', ALL_SCOPES, 'owner');
    const { runId } = await o.startRun('SME0009', {}, 'accountant');
    await o.idle();
    const t = await o.runTrace(runId);
    expect(t.status).toBe('done');
    expect(t.llmCalls.map((c) => [c.job, c.mode, c.usedTemplate])).toEqual([['explainHealth', 'live', true], ['draftDossier', 'live', true]]);
    expect(t.llmCalls[0]!.error).toMatch(/HTTP 503/);
    expect((await o.health('SME0009', 'owner')).explanation?.title).toBeTruthy();
  });

  it('an engine failure fails the run and gives the case its status back', async () => {
    o = await testOrch({ loadCase: () => { throw new Error('dataset offline'); } });
    await o.consent('SME0009', ALL_SCOPES, 'owner');
    const { runId } = await o.startRun('SME0009', {}, 'accountant');
    await o.idle();
    expect(await o.runTrace(runId)).toMatchObject({ status: 'failed' });
    expect((await o.caseView('SME0009', 'owner')).status).toBe('consented');
    expect((await o.audit({ caseId: 'SME0009' })).events[0]!.action).toMatch(/^Chạy lỗi ở bước/);
  });

  it('a run left "running" by a stopped process is failed when the store opens again', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'biz-recover-'));
    const a = await createOrchestrator({ dbPath: join(dir, 'pglite'), llm: MOCK_LLM, stepDelayMs: 200 });
    await a.consent('SME0009', ALL_SCOPES, 'owner');
    const { runId } = await a.startRun('SME0009', {}, 'accountant');
    await a.close(); // the process stops mid-run: the store still says "running"
    await a.idle();
    const b = await createOrchestrator({ dbPath: join(dir, 'pglite'), llm: MOCK_LLM }); // the "restarted" process
    expect((await b.runView(runId)).status).toBe('failed');
    expect((await b.caseView('SME0009', 'owner')).status).toBe('consented');
    await b.close();
    rmSync(dir, { recursive: true, force: true });
  }, 60_000); // a PGlite folder on disk, opened twice

  it('on a shared store a cold start leaves live runs alone; a run idle past staleRunMs is failed', async () => {
    o = await testOrch({ stepDelayMs: 200 });
    await o.consent('SME0009', ALL_SCOPES, 'owner');
    const { runId } = await o.startRun('SME0009', {}, 'accountant');
    const cold = await createOrchestrator({ store: o.store, llm: MOCK_LLM, staleRunMs: 60_000 }); // another instance starts
    expect((await cold.runView(runId)).status).toBe('running');
    const later = await createOrchestrator({ store: o.store, llm: MOCK_LLM, staleRunMs: 0 }); // as if its steps stopped long ago
    expect((await later.runView(runId)).status).toBe('failed');
    expect((await later.caseView('SME0009', 'owner')).status).toBe('consented');
    await o.idle(); // the first instance finishes its run but writes no result over the failure
    expect((await o.runView(runId)).status).toBe('failed');
    expect((await o.caseView('SME0009', 'owner')).status).toBe('consented');
    await cold.close(); // a store passed in stays open
    expect(await o.store.caseIds()).toEqual(['SME0009']);
  });

  it('atom: prints all ten steps of SME1136', async () => {
    const out = (await atom.run({ smeId: 'SME1136', data: loadCase('SME1136'), params: {} })) as { steps: string[] };
    expect(out.steps).toHaveLength(10);
    expect(out.steps[9]).toMatch(/^10\. review \[pending/);
  });
});
