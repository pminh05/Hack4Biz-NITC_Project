import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { atom, openStore, type Store } from './index.ts';

let s: Store | undefined, dir: string | undefined;
afterEach(async () => {
  await s?.close();
  s = undefined;
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = undefined;
});
const fresh = async () => (s = await openStore(':memory:'));

describe('store', () => {
  it('creates the 7 Contract tables plus llm_calls and step_traces, in a folder it makes', async () => {
    const out = await atom.run({ smeId: 'SME0009', data: undefined as never, params: {} });
    expect(out.tables).toEqual(['audit', 'case_state', 'edits', 'flags', 'llm_calls', 'params', 'reviews', 'runs', 'step_traces']);
    expect(out.triggers).toContain('audit_no_update');
    expect(out.version).toBe(1);
    dir = mkdtempSync(join(tmpdir(), 'biz-store-'));
    s = await openStore(join(dir, 'nested', 'pglite'));
    expect(existsSync(join(dir, 'nested', 'pglite'))).toBe(true);
    expect(await s.caseIds()).toEqual([]);
  }, 60_000); // a new PGlite folder on disk takes seconds

  it('keeps one row per case; only the given fields change', async () => {
    await fresh();
    await s!.putCase('SME0009', { status: 'consented', consentAt: '2026-12-03T01:41:00.000Z', scopes: { cic: true, acct: true, inv: true } });
    const st = await s!.putCase('SME0009', { submitDate: '2026-12-10' });
    expect(st).toMatchObject({ caseId: 'SME0009', status: 'consented', submitDate: '2026-12-10', scopes: { cic: true, acct: true, inv: true }, runId: null });
    expect(await s!.getCase('SME1091')).toBeNull();
    await s!.dropCase('SME0009');
    expect(await s!.getCase('SME0009')).toBeNull();
  });

  it('moveCase changes a case only while it still has the expected status (one of two racing calls wins)', async () => {
    await fresh();
    await s!.putCase('SME0009', { status: 'consented' });
    const [x, y] = await Promise.all([
      s!.moveCase('SME0009', { status: 'consented' }, { status: 'running', runId: 'r-1' }),
      s!.moveCase('SME0009', { status: 'consented' }, { status: 'running', runId: 'r-2' }),
    ]);
    expect([x, y].sort()).toEqual([false, true]);
    expect((await s!.getCase('SME0009'))?.status).toBe('running');
  });

  it('audit is append-only and filters by one case', async () => {
    await fresh();
    await s!.audit({ actor: 'Chủ SME', role: 'owner', caseId: 'SME0009', action: 'a' });
    await s!.audit({ actor: 'Bizziz', role: 'agent', caseId: 'SME1091', action: 'b' });
    await s!.audit({ actor: 'Vận hành', role: 'ops', caseId: null, action: 'c' });
    await expect(s!.run(`UPDATE audit SET action = 'x'`)).rejects.toThrow(/append-only/);
    await expect(s!.run('DELETE FROM audit')).rejects.toThrow(/append-only/);
    await expect(s!.run('TRUNCATE audit')).rejects.toThrow(/append-only/);
    expect((await s!.auditEvents({ caseId: 'SME0009' })).map((e) => e.action)).toEqual(['a']);
    expect((await s!.auditEvents()).map((e) => e.action)).toEqual(['c', 'b', 'a']);
  });

  it('tx is all or nothing; a call inside it joins it', async () => {
    await fresh();
    await expect(s!.tx(async () => {
      await s!.audit({ actor: 'x', role: 'ops', caseId: null, action: 'kept?' });
      await s!.tx(() => s!.audit({ actor: 'x', role: 'ops', caseId: null, action: 'nested' }));
      throw new Error('boom');
    })).rejects.toThrow('boom');
    expect(await s!.auditEvents()).toEqual([]);
  });

  it('times sort as text in byte order, whatever the server locale', async () => {
    await fresh();
    for (const at of ['2026-12-03T10:00:00.000Z', '2026-12-03T09:59:59.999Z']) await s!.run('INSERT INTO audit (at, actor, role, case_id, action) VALUES (?, ?, ?, ?, ?)', at, 'x', 'ops', null, at);
    expect((await s!.auditEvents({ from: '2026-12-03T10:00:00.000Z' })).map((e) => e.action)).toEqual(['2026-12-03T10:00:00.000Z']);
  });
});
