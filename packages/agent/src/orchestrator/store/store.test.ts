import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { atom, openStore, type Store } from './index.ts';

let s: Store, dir: string;
afterEach(() => {
  s?.close();
  if (dir) rmSync(dir, { recursive: true, force: true });
});
const fresh = () => {
  dir = mkdtempSync(join(tmpdir(), 'biz-store-'));
  return (s = openStore(join(dir, 'nested', 'app.sqlite')));
};

describe('store', () => {
  it('creates the 7 Contract tables plus llm_calls and step_traces, in a folder it makes', async () => {
    const out = await atom.run({ smeId: 'SME0009', data: undefined as never, params: {} });
    expect(out.tables).toEqual(['audit', 'case_state', 'edits', 'flags', 'llm_calls', 'params', 'reviews', 'runs', 'step_traces']);
    expect(out.triggers).toContain('audit_no_update');
    fresh();
    expect(s.caseIds()).toEqual([]);
  });

  it('keeps one row per case; only the given fields change', () => {
    fresh();
    s.putCase('SME0009', { status: 'consented', consentAt: '2026-12-03T01:41:00.000Z', scopes: { cic: true, acct: true, inv: true } });
    const st = s.putCase('SME0009', { submitDate: '2026-12-10' });
    expect(st).toMatchObject({ caseId: 'SME0009', status: 'consented', submitDate: '2026-12-10', scopes: { cic: true, acct: true, inv: true }, runId: null });
    expect(s.getCase('SME1091')).toBeNull();
    s.dropCase('SME0009');
    expect(s.getCase('SME0009')).toBeNull();
  });

  it('audit is append-only and filters by one case', () => {
    fresh();
    s.audit({ actor: 'Chủ SME', role: 'owner', caseId: 'SME0009', action: 'a' });
    s.audit({ actor: 'Bizziz', role: 'agent', caseId: 'SME1091', action: 'b' });
    s.audit({ actor: 'Vận hành', role: 'ops', caseId: null, action: 'c' });
    expect(() => s.run(`UPDATE audit SET action = 'x'`)).toThrow(/append-only/);
    expect(() => s.run('DELETE FROM audit')).toThrow(/append-only/);
    expect(s.auditEvents({ caseId: 'SME0009' }).map((e) => e.action)).toEqual(['a']);
    expect(s.auditEvents().map((e) => e.action)).toEqual(['c', 'b', 'a']);
  });

  it('tx is all or nothing', () => {
    fresh();
    expect(() => s.tx(() => {
      s.audit({ actor: 'x', role: 'ops', caseId: null, action: 'kept?' });
      throw new Error('boom');
    })).toThrow('boom');
    expect(s.auditEvents()).toEqual([]);
  });
});
