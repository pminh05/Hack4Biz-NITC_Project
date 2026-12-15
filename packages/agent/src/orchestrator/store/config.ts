// Where the store lives. DATABASE_URL set: Postgres (Supabase in the cloud), shared by every instance.
// Unset, or APP_STORE=pglite: PGlite, Postgres in this process (local dev, e2e, tests), in the folder APP_DB_PATH
// or in memory. Errors name the variable, never its value.
import { isAbsolute, resolve } from 'node:path';
import { loadEnv, repoRoot } from '@biz/data';
import type { Options, PostgresType } from 'postgres';

type Env = Record<string, string | undefined>;
export type PgOptions = Options<Record<string, PostgresType>>;
export type StoreTarget =
  | { kind: 'postgres'; url?: string; options: PgOptions }
  | { kind: 'pglite'; dir: string | null }; // null: in memory

/** Supavisor transaction pooler (port 6543): no prepared statements, a small pool per instance. */
const POOL = (env: Env): PgOptions => ({ prepare: false, max: Number(env.DATABASE_POOL_MAX) || 3, idle_timeout: 20, connect_timeout: 10 });

/**
 * DATABASE_URL as a postgres:// URI is used as is. As the Supabase project URL (https://<ref>.supabase.co) it
 * needs DATABASE_PASSWORD and DATABASE_POOLER_HOST: an options object, so the password needs no URL encoding.
 */
export function postgresTarget(env: Env = process.env): StoreTarget | null {
  const url = env.DATABASE_URL?.trim();
  if (!url) return null;
  if (/^postgres(ql)?:\/\//i.test(url)) return { kind: 'postgres', url, options: POOL(env) };
  const ref = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/i.exec(url)?.[1];
  if (!ref) throw new Error('DATABASE_URL must be a postgres:// URI or the Supabase project URL https://<ref>.supabase.co');
  if (!env.DATABASE_PASSWORD) throw new Error('DATABASE_PASSWORD is not set (needed with a Supabase project URL)');
  if (!env.DATABASE_POOLER_HOST?.trim()) throw new Error('DATABASE_POOLER_HOST is not set (Supabase > Connect > Transaction pooler host)');
  return {
    kind: 'postgres',
    options: {
      ...POOL(env), host: env.DATABASE_POOLER_HOST.trim(), port: 6543, user: `postgres.${ref.toLowerCase()}`,
      password: env.DATABASE_PASSWORD, database: 'postgres', ssl: 'require',
    },
  };
}

/** PGlite folder from APP_DB_PATH (default data/pglite); an old `*.sqlite` value becomes `*.pglite`. */
export function pgliteDir(path?: string): string | null {
  if (path === ':memory:') return null;
  loadEnv();
  const p = (path ?? process.env.APP_DB_PATH ?? '').trim() || 'data/pglite';
  const dir = p.replace(/\.sqlite3?$/i, '.pglite');
  return isAbsolute(dir) ? dir : resolve(repoRoot(), dir);
}

/** An explicit dbPath (tests, scratch) or APP_STORE=pglite means PGlite; otherwise DATABASE_URL wins. */
export function storeTarget(dbPath?: string): StoreTarget {
  loadEnv();
  if (dbPath !== undefined || process.env.APP_STORE?.trim().toLowerCase() === 'pglite') return { kind: 'pglite', dir: pgliteDir(dbPath) };
  return postgresTarget() ?? { kind: 'pglite', dir: pgliteDir() };
}
