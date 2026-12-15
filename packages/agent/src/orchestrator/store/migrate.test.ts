// Schema versions and the store target. No network: PGlite stands in for Postgres (same SQL dialect).
import { afterEach, describe, expect, it } from 'vitest';
import { postgresTarget, storeTarget } from './config.ts';
import { openDriver, type Driver } from './driver.ts';
import { checkSchema, migrate, schemaVersion } from './migrate.ts';
import { SCHEMA_VERSION } from './schema.ts';

let d: Driver | undefined;
afterEach(async () => {
  await d?.close();
  d = undefined;
});

describe('migrations', () => {
  it('a database without the schema is refused with a clear message; migrate is idempotent', async () => {
    d = await openDriver({ kind: 'pglite', dir: null });
    expect(await schemaVersion(d)).toBeNull();
    await expect(checkSchema(d)).rejects.toThrow(/schema is missing.*pnpm db:migrate/);
    expect(await migrate(d)).toBe(SCHEMA_VERSION);
    expect(await migrate(d)).toBe(SCHEMA_VERSION); // a second run changes nothing
    expect(await checkSchema(d)).toBe(SCHEMA_VERSION);
    expect((await d.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM schema_version', [])).rows[0]!.n).toBe(1);
  });

  it('every app table has row level security on (Supabase Data API sees nothing)', async () => {
    d = await openDriver({ kind: 'pglite', dir: null });
    await migrate(d);
    const r = await d.query<{ relname: string }>(`SELECT relname FROM pg_class WHERE relkind = 'r' AND relnamespace = 'public'::regnamespace AND NOT relrowsecurity`, []);
    expect(r.rows).toEqual([]);
  });
});

describe('store target', () => {
  it('no DATABASE_URL: none (PGlite); a postgres:// URI as is, pooler settings', () => {
    expect(postgresTarget({})).toBeNull();
    const t = postgresTarget({ DATABASE_URL: 'postgres://u:p@h:6543/db' });
    expect(t).toMatchObject({ kind: 'postgres', url: 'postgres://u:p@h:6543/db', options: { prepare: false, max: 3 } });
  });

  it('APP_STORE=pglite keeps the store local even with DATABASE_URL set', () => {
    const saved = { DATABASE_URL: process.env.DATABASE_URL, APP_STORE: process.env.APP_STORE };
    try {
      process.env.DATABASE_URL = 'postgres://u:p@h:6543/db';
      process.env.APP_STORE = 'pglite';
      expect(storeTarget().kind).toBe('pglite');
      process.env.APP_STORE = '';
      expect(storeTarget().kind).toBe('postgres');
    } finally {
      for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  });

  it('a Supabase project URL needs the password and the pooler host; errors never show a value', () => {
    const url = 'https://abcdefghijklmnopqrst.supabase.co';
    expect(() => postgresTarget({ DATABASE_URL: url })).toThrow(/DATABASE_PASSWORD is not set/);
    expect(() => postgresTarget({ DATABASE_URL: url, DATABASE_PASSWORD: 'p@ss:/word' })).toThrow(/DATABASE_POOLER_HOST is not set/);
    expect(() => postgresTarget({ DATABASE_URL: 'https://example.com', DATABASE_PASSWORD: 'secret-x' })).toThrow(/^(?!.*secret-x).*DATABASE_URL must be/);
    const t = postgresTarget({ DATABASE_URL: url, DATABASE_PASSWORD: 'p@ss:/word', DATABASE_POOLER_HOST: 'aws-0-ap-southeast-1.pooler.supabase.com' });
    expect(t).toEqual({
      kind: 'postgres',
      options: {
        prepare: false, max: 3, idle_timeout: 20, connect_timeout: 10, ssl: 'require',
        host: 'aws-0-ap-southeast-1.pooler.supabase.com', port: 6543, user: 'postgres.abcdefghijklmnopqrst', password: 'p@ss:/word', database: 'postgres',
      },
    });
  });
});
