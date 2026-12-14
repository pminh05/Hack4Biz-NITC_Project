// Block `store`: app.sqlite at APP_DB_PATH (node:sqlite), tables created if missing, case state and the
// append-only audit log. Every case-scoped function takes exactly one caseId [ASM §Crit-Penalty].
import { mkdirSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { Atom, CaseStatus, Role } from '@biz/contracts';
import { loadEnv, repoRoot } from '@biz/data';
import type { AuditEvent, ConsentScopes } from '../types.ts';
import { SCHEMA } from './schema.ts';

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

/** APP_DB_PATH from .env, resolved against the repo root (default data/app.sqlite). */
export function appDbPath(): string {
  loadEnv();
  const p = process.env.APP_DB_PATH || 'data/app.sqlite';
  return p === ':memory:' || isAbsolute(p) ? p : resolve(repoRoot(), p);
}

type Row = Record<string, SQLInputValue>;
const COLS: Record<keyof Omit<CaseState, 'caseId'>, string> = {
  status: 'status', consentAt: 'consent_at', scopes: 'scopes', submitDate: 'submit_date',
  runId: 'run_id', doneRunId: 'done_run_id', rmNote: 'rm_note', updatedAt: 'updated_at',
};

export function openStore(path = appDbPath()) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA busy_timeout = 3000;');
  if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);

  const one = <T = Row>(sql: string, ...a: SQLInputValue[]) => db.prepare(sql).get(...a) as T | undefined;
  const all = <T = Row>(sql: string, ...a: SQLInputValue[]) => db.prepare(sql).all(...a) as T[];
  const run = (sql: string, ...a: SQLInputValue[]) => db.prepare(sql).run(...a);
  let depth = 0;
  /** All or nothing; nested calls join the outer transaction. */
  function tx<T>(fn: () => T): T {
    if (depth > 0) return fn();
    db.exec('BEGIN IMMEDIATE');
    depth++;
    try {
      const out = fn();
      db.exec('COMMIT');
      return out;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    } finally {
      depth--;
    }
  }

  const toCase = (r: Row): CaseState => ({
    caseId: String(r.case_id), status: r.status as CaseStatus, consentAt: (r.consent_at as string) ?? null,
    scopes: r.scopes ? (JSON.parse(String(r.scopes)) as ConsentScopes) : null, submitDate: String(r.submit_date ?? ''),
    runId: (r.run_id as string) ?? null, doneRunId: (r.done_run_id as string) ?? null, rmNote: String(r.rm_note ?? ''),
    updatedAt: String(r.updated_at),
  });

  return {
    db, one, all, run, tx,
    now: () => new Date().toISOString(),
    getCase(caseId: string): CaseState | null {
      const r = one('SELECT * FROM case_state WHERE case_id = ?', caseId);
      return r ? toCase(r) : null;
    },
    /** Insert or update one case's state; only the given fields change. */
    putCase(caseId: string, patch: Partial<Omit<CaseState, 'caseId' | 'updatedAt'>>): CaseState {
      const now = new Date().toISOString();
      run(`INSERT INTO case_state (case_id, status, updated_at) VALUES (?, 'none', ?) ON CONFLICT(case_id) DO NOTHING`, caseId, now);
      const entries = Object.entries({ ...patch, updatedAt: now }) as [keyof typeof COLS, unknown][];
      const value = (k: string, v: unknown) => (k === 'scopes' && v ? JSON.stringify(v) : (v as SQLInputValue));
      run(`UPDATE case_state SET ${entries.map(([k]) => `${COLS[k]} = ?`).join(', ')} WHERE case_id = ?`,
        ...entries.map(([k, v]) => value(k, v)), caseId);
      return this.getCase(caseId)!;
    },
    /** Demo reset: the case starts over (runs, reviews and audit stay). */
    dropCase: (caseId: string) => void run('DELETE FROM case_state WHERE case_id = ?', caseId),
    caseIds: () => all<{ case_id: string }>('SELECT case_id FROM case_state ORDER BY case_id').map((r) => r.case_id),
    audit(e: AuditInput): void {
      run('INSERT INTO audit (at, actor, role, case_id, action) VALUES (?, ?, ?, ?, ?)', new Date().toISOString(), e.actor, e.role, e.caseId, e.action);
    },
    /** Newest first. Without caseId: every case (ops log); with it: that case only. */
    auditEvents(q: AuditQuery = {}): AuditEvent[] {
      const where: string[] = [];
      const args: SQLInputValue[] = [];
      if (q.caseId) where.push('case_id = ?'), args.push(q.caseId);
      if (q.from) where.push('at >= ?'), args.push(q.from);
      if (q.to) where.push('at <= ?'), args.push(q.to);
      const sql = `SELECT at, actor, role, case_id, action FROM audit ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id DESC LIMIT ?`;
      return all(sql, ...args, q.limit ?? 500).map((r) => ({
        at: String(r.at), actor: String(r.actor), role: r.role as AuditEvent['role'], caseId: (r.case_id as string) ?? null, action: String(r.action),
      }));
    },
    close: () => db.isOpen && db.close(),
  };
}

export type Store = ReturnType<typeof openStore>;

// `pnpm atom store --case SME0009`: a fresh in-memory store, its tables and triggers.
export const atom: Atom<{ tables: string[]; triggers: string[] }> = {
  name: 'store',
  run: () => {
    const s = openStore(':memory:');
    const names = (type: string) => s.all<{ name: string }>('SELECT name FROM sqlite_master WHERE type = ? ORDER BY name', type).map((r) => r.name);
    const out = { tables: names('table').filter((n) => !n.startsWith('sqlite_')), triggers: names('trigger') };
    s.close();
    return out;
  },
};
