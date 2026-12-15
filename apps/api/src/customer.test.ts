// P12 finding 7: what the owner reads carries no internal code (SME id, order id, § rule, week code) and no
// wording of a loan decision ("giải ngân" included), on the seven sample cases from consent to approval.
// The RM keeps the raw engine strings. In-memory store, LLM mock. [ASM §6.4-P2]
import { findBanned, findCodes, RunStarted } from '@biz/contracts';
import { SAMPLE_CASES } from '@biz/agent';
import { afterEach, describe, expect, it } from 'vitest';
import { ALL_SCOPES, testApp, type TestApp } from './test-support.ts';

let t: TestApp;
afterEach(async () => t?.dispose());

const KEEP = new Set(['caseId', 'case_id', 'sme_id', 'runId', 'code', 'id', 'key', 'table', 'column', 'status']); // identifiers and enums, not prose
const QUESTIONS = ['Tôi có nên vay không?', 'Vì sao thiếu tiền?', 'Khi nào tiền về?', 'Cần chuẩn bị giấy tờ gì?'];

/** Every prose string of a response with what findCodes and findBanned see in it. */
function problems(where: string, body: unknown): string[] {
  const out: string[] = [];
  const walk = (v: unknown, key: string, path: string) => {
    if (typeof v === 'string' && !KEEP.has(key)) {
      const hit = [...findCodes(v), ...findBanned(v)];
      if (hit.length) out.push(`${where} ${path}: ${hit.join(', ')} in "${v}"`);
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, key, `${path}[${i}]`));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k, `${path}.${k}`);
  };
  walk(body, '', '');
  return out;
}

describe('customer wording on the seven sample cases (finding 7)', () => {
  it('owner responses hold no internal code and no loan-decision wording, before and after approval', async () => {
    t = await testApp();
    const found: string[] = [];
    const read = async (method: 'GET' | 'POST', path: string, body?: unknown) => {
      const r = await t.api(method, path, 'owner', body);
      expect([path, r.status]).toEqual([path, 200]);
      found.push(...problems(`${method} ${path}`, r.body));
      return r.body;
    };
    let rawCodes = 0;
    for (const id of SAMPLE_CASES) {
      await t.api('POST', `/cases/${id}/consent`, 'owner', { scopes: ALL_SCOPES });
      const { runId } = RunStarted.parse((await t.api('POST', `/cases/${id}/runs`, 'accountant', {})).body);
      await t.settle(runId);
      await read('GET', `/cases/${id}/health`);
      await read('GET', `/runs/${runId}?caseId=${id}`);
      for (const question of QUESTIONS) await read('POST', `/cases/${id}/ask`, { question });
      await t.api('POST', `/cases/${id}/review`, 'rm', { action: 'approve', runId });
      await read('GET', `/cases/${id}/health`);
      await read('GET', `/cases/${id}/dossier`);
      await read('GET', `/runs/${runId}?caseId=${id}`);
      for (const question of QUESTIONS) await read('POST', `/cases/${id}/ask`, { question });
      const rm = [(await t.api('GET', `/cases/${id}/health`, 'rm')).body, (await t.api('GET', `/cases/${id}/dossier`, 'rm')).body];
      rawCodes += problems('rm', rm).length;
    }
    await read('GET', '/cases');
    expect(found).toEqual([]);
    expect(rawCodes).toBeGreaterThan(0); // the RM still reads the engine's own words
  });
});
