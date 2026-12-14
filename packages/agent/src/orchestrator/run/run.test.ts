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
    o = testOrch({ stepDelayMs: 15 });
    o.consent('SME0009', ALL_SCOPES, 'owner');
    const { runId } = o.startRun('SME0009', {}, 'accountant');
    expect(await codeOf(() => o.startRun('SME0009', {}, 'accountant'))).toBe('INVALID_STATE');
    const seen = new Set<number | null>();
    while (o.runView(runId).status === 'running') {
      seen.add(o.runView(runId).currentStep);
      await new Promise((r) => setTimeout(r, 5));
    }
    expect([...seen].filter((x) => x != null).length).toBeGreaterThanOrEqual(4);
    expect(o.runView(runId).currentStep).toBe(10); // waiting for the RM
  });

  it('step lines are plain, masked text a screen may show (no banned words, no internal codes)', async () => {
    o = testOrch();
    for (const id of ['SME0009', 'SME0007', 'SME1123', 'SME0119']) {
      o.consent(id, ALL_SCOPES, 'owner');
      const { runId } = o.startRun(id, {}, 'accountant');
      await o.idle();
      const text = o.runView(runId).steps.map((s) => `${s.inputSummary} ${s.outputSummary}`).join('\n');
      expect(checkBanned(text)).toEqual([]);
      expect(checkCodes(text)).toEqual([]);
    }
  });

  it('the submission date goes into the run params; out of range is INVALID_INPUT (422)', async () => {
    o = testOrch();
    o.consent('SME1136', ALL_SCOPES, 'owner');
    expect(await codeOf(() => o.startRun('SME1136', { submitDate: '2026-11-01' }, 'accountant'))).toBe('INVALID_INPUT');
    const { runId } = o.startRun('SME1136', { submitDate: '2026-12-15' }, 'accountant');
    await o.idle();
    expect(o.caseView('SME1136', 'accountant').submitDate).toBe('2026-12-15');
    expect(o.runView(runId).status).toBe('done');
    expect(o.health('SME1136', 'accountant').assumptions.at(-1)).toContain('15/12/2026');
  });

  it('an LLM that fails never blocks: code-written sentences, the error recorded', async () => {
    const down = { config: { ...MOCK_LLM.config, mode: 'live' as const, apiKey: 'test-key-not-real', models: ['x/y'] },
      fetch: (async () => new Response('{"error":{"message":"down"}}', { status: 503 })) as typeof fetch };
    o = testOrch({ llm: down });
    o.consent('SME0009', ALL_SCOPES, 'owner');
    const { runId } = o.startRun('SME0009', {}, 'accountant');
    await o.idle();
    const t = o.runTrace(runId);
    expect(t.status).toBe('done');
    expect(t.llmCalls.map((c) => [c.job, c.mode, c.usedTemplate])).toEqual([['explainHealth', 'live', true], ['draftDossier', 'live', true]]);
    expect(t.llmCalls[0]!.error).toMatch(/HTTP 503/);
    expect(o.health('SME0009', 'owner').explanation?.title).toBeTruthy();
  });

  it('an engine failure fails the run and gives the case its status back', async () => {
    o = testOrch({ loadCase: () => { throw new Error('dataset offline'); } });
    o.consent('SME0009', ALL_SCOPES, 'owner');
    const { runId } = o.startRun('SME0009', {}, 'accountant');
    await o.idle();
    expect(o.runTrace(runId)).toMatchObject({ status: 'failed' });
    expect(o.caseView('SME0009', 'owner').status).toBe('consented');
    expect(o.audit({ caseId: 'SME0009' }).events[0]!.action).toMatch(/^Chạy lỗi ở bước/);
  });

  it('a run left "running" by a stopped process is failed when the store opens again', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'biz-recover-'));
    const path = join(dir, 'app.sqlite');
    const a = createOrchestrator({ dbPath: path, llm: MOCK_LLM, stepDelayMs: 50 });
    a.consent('SME0009', ALL_SCOPES, 'owner');
    const { runId } = a.startRun('SME0009', {}, 'accountant');
    const b = createOrchestrator({ dbPath: path, llm: MOCK_LLM }); // the "restarted" process
    expect(b.runView(runId).status).toBe('failed');
    expect(b.caseView('SME0009', 'owner').status).toBe('consented');
    await a.idle().catch(() => undefined);
    a.close();
    b.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it('atom: prints all ten steps of SME1136', async () => {
    const out = (await atom.run({ smeId: 'SME1136', data: loadCase('SME1136'), params: {} })) as { steps: string[] };
    expect(out.steps).toHaveLength(10);
    expect(out.steps[9]).toMatch(/^10\. review \[pending/);
  });
});
