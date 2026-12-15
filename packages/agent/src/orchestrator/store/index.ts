// Block `store`: the app's Postgres (Supabase when DATABASE_URL is set, PGlite otherwise), case state and the
// append-only audit log. Every call is async. Every case-scoped function takes exactly one caseId [ASM §Crit-Penalty].
import { AsyncLocalStorage } from 'node:async_hooks';
import type { Atom, CaseStatus, Role } from '@biz/contracts';
import type { AuditEvent, ConsentScopes } from '../types.ts';
import { storeTarget, type StoreTarget } from './config.ts';
import { openDriver, type Exec } from './driver.ts';
import { checkSchema, migrate } from './migrate.ts';

export { pgliteDir, postgresTarget, storeTarget, type StoreTarget } from './config.ts';
export { checkSchema, migrate, schemaVersion } from './migrate.ts';
export { openDriver, type Driver } from './driver.ts';
export { SCHEMA_VERSION } from './schema.ts';

export type CaseState = {
  caseId: string;
  status: CaseStatus;
  consentAt: string | null;
  scopes: ConsentScopes | null;
  submitDate: string;
  runId: string | null; // latest run started
  doneRunId: string | null; // latest run that finished
  rmNote: string;
  updatedAt: string;
};
export type AuditInput = { actor: string; role: Role | 'agent'; caseId: string | null; action: string };
export type AuditQuery = { caseId?: string; from?: string; to?: string; limit?: number };
type Patch = Partial<Omit<CaseState, 'caseId' | 'updatedAt'>>;

type Row = Record<string, unknown>;
const COLS: Record<keyof Omit<CaseState, 'caseId'>, string> = {
  status: 'status', consentAt: 'consent_at', scopes: 'scopes', submitDate: 'submit_date',
  runId: 'run_id', doneRunId: 'done_run_id', rmNote: 'rm_note', updatedAt: 'updated_at',
};
const value = (k: string, v: unknown) => (k === 'scopes' && v ? JSON.stringify(v) : (v ?? null));
/** SQL is written with `?`; Postgres numbers them. */
const numbered = (sql: string) => {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
};

/**
 * Opens the store. A dbPath (tests: ':memory:', scratch, a folder) is PGlite, migrated on open; without one,
 * DATABASE_URL (Postgres, schema checked, never migrated here) or else PGlite at APP_DB_PATH.
 */
export async function openStore(dbPath?: string, target: StoreTarget = storeTarget(dbPath)) {
  const d = await openDriver(target, migrate); // an in-memory PGlite starts as a copy of a migrated template
  try {
    await (target.kind === 'pglite' ? migrate(d) : checkSchema(d));
  } catch (e) {
    await d.close();
    throw e;
  }
  const als = new AsyncLocalStorage<Exec>();
  // undefined is NULL on both drivers (postgres.js refuses it, PGlite would not: the same SQL must behave the same).
  const q = <T>(sql: string, a: unknown[]) => (als.getStore() ?? d).query<T>(numbered(sql), a.map((v) => v ?? null));
  const one = async <T = Row>(sql: string, ...a: unknown[]) => (await q<T>(sql, a)).rows[0];
  const all = async <T = Row>(sql: string, ...a: unknown[]) => (await q<T>(sql, a)).rows;
  const run = async (sql: string, ...a: unknown[]) => ({ changes: (await q(sql, a)).count });
  /** All or nothing on one connection; a call inside another joins it (same async context). */
  const tx = <T>(fn: () => Promise<T>): Promise<T> => (als.getStore() ? fn() : d.begin((t) => als.run(t, fn)));
  const now = () => new Date().toISOString();

  const toCase = (r: Row): CaseState => ({
    caseId: String(r.case_id), status: r.status as CaseStatus, consentAt: (r.consent_at as string) ?? null,
    scopes: r.scopes ? (JSON.parse(String(r.scopes)) as ConsentScopes) : null, submitDate: String(r.submit_date ?? ''),
    runId: (r.run_id as string) ?? null, doneRunId: (r.done_run_id as string) ?? null, rmNote: String(r.rm_note ?? ''),
    updatedAt: String(r.updated_at),
  });
  const getCase = async (caseId: string) => {
    const r = await one('SELECT * FROM case_state WHERE case_id = ?', caseId);
    return r ? toCase(r) : null;
  };
  const set = (patch: Patch) => {
    const entries = Object.entries({ ...patch, updatedAt: now() }) as [keyof typeof COLS, unknown][];
    return { sql: entries.map(([k]) => `${COLS[k]} = ?`).join(', '), args: entries.map(([k, v]) => value(k, v)) };
  };

  return {
    kind: target.kind,
    /** Several instances share it (Postgres); a PGlite store belongs to this process alone. */
    shared: target.kind === 'postgres',
    one, all, run, tx, now, getCase,
    /** Runs fn outside any open transaction (background work started from inside one). */
    detach: <T>(fn: () => T): T => als.exit(fn),
    /** Insert or update one case's state; only the given fields change. */
    async putCase(caseId: string, patch: Patch): Promise<CaseState> {
      return tx(async () => {
        await run(`INSERT INTO case_state (case_id, status, updated_at) VALUES (?, 'none', ?) ON CONFLICT (case_id) DO NOTHING`, caseId, now());
        const s = set(patch);
        await run(`UPDATE case_state SET ${s.sql} WHERE case_id = ?`, ...s.args, caseId);
        return (await getCase(caseId))!;
      });
    },
    /** Compare and set: changes the case only while it still has the expected fields; false otherwise (a race lost). */
    async moveCase(caseId: string, expect: Pick<Patch, 'status' | 'doneRunId'>, patch: Patch): Promise<boolean> {
      const s = set(patch);
      const where = Object.entries(expect).map(([k]) => `${COLS[k as keyof typeof COLS]} = ?`);
      const r = await run(`UPDATE case_state SET ${s.sql} WHERE case_id = ? AND ${where.join(' AND ')}`, ...s.args, caseId, ...Object.values(expect));
      return r.changes === 1;
    },
    /** Demo reset: the case starts over (runs, reviews and audit stay). */
    dropCase: async (caseId: string) => void (await run('DELETE FROM case_state WHERE case_id = ?', caseId)),
    caseIds: async () => (await all<{ case_id: string }>('SELECT case_id FROM case_state ORDER BY case_id')).map((r) => r.case_id),
    async audit(e: AuditInput): Promise<void> {
      await run('INSERT INTO audit (at, actor, role, case_id, action) VALUES (?, ?, ?, ?, ?)', now(), e.actor, e.role, e.caseId, e.action);
    },
    /** Newest first. Without caseId: every case (ops log); with it: that case only. */
    async auditEvents(f: AuditQuery = {}): Promise<AuditEvent[]> {
      const where: string[] = [];
      const args: unknown[] = [];
      if (f.caseId) where.push('case_id = ?'), args.push(f.caseId);
      if (f.from) where.push('at >= ?'), args.push(f.from);
      if (f.to) where.push('at <= ?'), args.push(f.to);
      const sql = `SELECT at, actor, role, case_id, action FROM audit ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id DESC LIMIT ?`;
      return (await all(sql, ...args, f.limit ?? 500)).map((r) => ({
        at: String(r.at), actor: String(r.actor), role: r.role as AuditEvent['role'], caseId: (r.case_id as string) ?? null, action: String(r.action),
      }));
    },
    close: () => d.close(),
  };
}

export type Store = Awaited<ReturnType<typeof openStore>>;

// `pnpm atom store --case SME0009`: a fresh in-memory store, its tables, triggers and schema version.
export const atom: Atom<{ tables: string[]; triggers: string[]; version: number }> = {
  name: 'store',
  run: async () => {
    const s = await openStore(':memory:');
    const names = async (sql: string) => (await s.all<{ name: string }>(sql)).map((r) => r.name);
    const out = {
      tables: await names(`SELECT tablename AS name FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'schema_version' ORDER BY 1`),
      triggers: await names('SELECT DISTINCT tgname AS name FROM pg_trigger WHERE NOT tgisinternal ORDER BY 1'),
      version: Number((await s.one<{ v: number }>('SELECT MAX(version) AS v FROM schema_version'))?.v),
    };
    await s.close();
    return out;
  },
};
