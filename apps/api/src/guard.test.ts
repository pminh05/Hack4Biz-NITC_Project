// The guards around the routes: the role table of the Contract, one case per request, no loan action,
// logs without names. [ASM §6.4-P2] [ASM §6.4-P4] [ASM §Crit-Penalty]
import { ENDPOINTS, Role, RunStarted } from '@biz/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { fastifyPath } from './route.ts';
import { ROUTES } from './routes/index.ts';
import { ALL_SCOPES, testApp, type TestApp } from './test-support.ts';

let t: TestApp;
afterEach(async () => t?.dispose());

const sample = (path: string) => path.replace('{id}', 'SME0009').replace('{runId}', 'r-x');

describe('guards', () => {
  it('serves exactly the 17 ENDPOINTS, and none disburses, signs or approves a loan [ASM §6.4-P2]', async () => {
    t = await testApp();
    const served: string[] = [];
    t.app.addHook('onRoute', (r) => void served.push(`${r.method} ${r.url}`));
    await t.app.ready();
    const contract = Object.values(ENDPOINTS).map((e) => `${e.method} /api/v1${fastifyPath(e.path)}`);
    expect(served.filter((s) => !s.startsWith('HEAD')).sort()).toEqual(contract.sort());
    expect(ROUTES.map((r) => r.name).sort()).toEqual(Object.keys(ENDPOINTS).sort());
    for (const s of served) expect(s).not.toMatch(/disburse|sign|loan\/approve|giai-ngan/i);
  });

  it('every endpoint refuses a role outside its "Vai" column with 403, before reading anything', async () => {
    t = await testApp();
    for (const [name, e] of Object.entries(ENDPOINTS)) {
      const wrong = Role.options.filter((r) => !(e.roles as readonly string[]).includes(r));
      for (const role of [...wrong, null]) {
        const r = await t.api(e.method, sample(e.path), role, e.method === 'GET' ? undefined : {});
        expect([name, role, r.status, r.body.error.code]).toEqual([name, role, 403, 'FORBIDDEN_ROLE']);
      }
    }
    expect(t.reads).toEqual([]);
  });

  it('case A never reads case B [ASM §Crit-Penalty]', async () => {
    t = await testApp();
    await t.api('POST', '/cases/SME0009/consent', 'owner', { scopes: ALL_SCOPES });
    const { runId } = RunStarted.parse((await t.api('POST', '/cases/SME0009/runs', 'accountant', {})).body);
    await t.settle(runId);
    // Consent on A opens nothing of B.
    expect((await t.api('GET', '/cases/SME1091/snapshot', 'accountant')).body.error.code).toBe('CONSENT_REQUIRED');
    expect((await t.api('GET', '/cases/SME1091/health', 'owner')).body.error.code).toBe('CONSENT_REQUIRED');
    // A run of A read in the scope of B is not found; in its own scope it is.
    expect((await t.api('GET', `/runs/${runId}?caseId=SME1091`, 'rm')).status).toBe(404);
    expect((await t.api('GET', `/runs/${runId}/trace?caseId=SME1091`, 'ops')).status).toBe(404);
    expect((await t.api('GET', `/runs/${runId}?caseId=SME0009`, 'rm')).body.caseId).toBe('SME0009');
    // No path tricks into another case.
    expect((await t.api('GET', '/cases/SME0009%2F..%2FSME1091/health', 'owner')).status).toBe(422);
    expect(new Set(t.reads)).toEqual(new Set(['SME0009']));
  });

  it('logs carry method, path and role, never the text people type [ASM §6.4-P4]', async () => {
    const logs: string[] = [];
    t = await testApp({ logs });
    await t.api('POST', '/cases/SME0009/consent', 'owner', { scopes: ALL_SCOPES });
    await t.api('POST', '/cases/SME0009/flags', 'accountant', { text: 'Công ty Hoa Sen Xanh trả chậm' });
    await t.api('POST', '/cases/SME0009/flags', 'accountant', { text: '' });
    const text = logs.join('\n');
    expect(text).toContain('"url":"/api/v1/cases/SME0009/flags"');
    expect(text).toContain('"role":"accountant"');
    expect(text).not.toContain('Hoa Sen');
  });
});
