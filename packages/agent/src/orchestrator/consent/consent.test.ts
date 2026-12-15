import { loadCase } from '@biz/data';
import { afterEach, describe, expect, it } from 'vitest';
import { ALL_SCOPES, codeOf, testOrch, type TestOrch } from '../test-support.ts';
import { atom } from './index.ts';

let o!: TestOrch;
afterEach(async () => {
  await o?.dispose();
  o = undefined as unknown as TestOrch; // each test makes its own
});

describe('consent, step 1 [ASM §6.4-P3]', () => {
  it('records time and scopes; a second consent is INVALID_STATE (409)', async () => {
    o = await testOrch();
    const r = await o.consent('SME0009', ALL_SCOPES, 'owner');
    expect(Date.parse(r.consentAt)).not.toBeNaN();
    expect(await o.caseView('SME0009', 'owner')).toMatchObject({ status: 'consented', consent: { consentAt: r.consentAt, scopes: ALL_SCOPES } });
    expect(await codeOf(() => o.consent('SME0009', ALL_SCOPES, 'owner'))).toBe('INVALID_STATE');
  });

  it('needs all three scopes, the owner role and a case that exists', async () => {
    o = await testOrch();
    expect(await codeOf(() => o.consent('SME0009', { cic: true, acct: false, inv: true }, 'owner'))).toBe('INVALID_INPUT');
    expect(await codeOf(() => o.consent('SME0009', ALL_SCOPES, 'rm'))).toBe('FORBIDDEN_ROLE');
    expect(await codeOf(() => o.consent('SME9999', ALL_SCOPES, 'owner'))).toBe('NOT_FOUND');
    expect(await codeOf(() => o.consent('x; DROP TABLE audit', ALL_SCOPES, 'owner'))).toBe('INVALID_INPUT');
    expect((await o.caseView('SME0009', 'owner')).status).toBe('none');
    expect(o.reads).toEqual([]);
  });

  it('after a demo reset the case needs consent again', async () => {
    o = await testOrch();
    await o.consent('SME0009', ALL_SCOPES, 'owner');
    expect(await o.reset('SME0009', 'ops')).toEqual({ reset: ['SME0009'] });
    expect(await codeOf(() => o.health('SME0009', 'owner'))).toBe('CONSENT_REQUIRED');
    expect((await o.audit({ caseId: 'SME0009' })).events[0]!.action).toBe('Đặt lại hồ sơ cho demo');
  });

  it('atom: consent, then 409 on the second call', async () => {
    const out = (await atom.run({ smeId: 'SME0009', data: loadCase('SME0009'), params: {} })) as { again: string; status: string };
    expect(out).toMatchObject({ again: 'INVALID_STATE', status: 'consented' });
  });
});
