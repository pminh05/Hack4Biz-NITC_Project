// Schema versions. `migrate` applies what is missing in one transaction (idempotent, one migrator at a time);
// PGlite runs it on open. On the shared Postgres the app only checks the version and refuses to start without
// it: `pnpm db:migrate` (or `pnpm db:check --migrate`) applies it, once, before a deploy.
import type { Driver, Exec } from './driver.ts';
import { MIGRATIONS, SCHEMA_VERSION, VERSION_TABLE } from './schema.ts';

const LOCK = 'SELECT pg_advisory_xact_lock(424242001)';

/** Highest applied version, or null when the database has no schema_version table yet. */
export async function schemaVersion(e: Exec): Promise<number | null> {
  const t = await e.query<{ t: string | null }>(`SELECT to_regclass('schema_version')::text AS t`, []);
  if (!t.rows[0]?.t) return null;
  const v = await e.query<{ v: number | null }>('SELECT MAX(version) AS v FROM schema_version', []);
  return v.rows[0]?.v ?? 0;
}

/** Applies every missing migration; returns the version now in place. */
export async function migrate(d: Driver): Promise<number> {
  return d.begin(async (tx) => {
    await tx.query(LOCK, []);
    await tx.script(VERSION_TABLE);
    const from = (await schemaVersion(tx)) ?? 0;
    for (const m of MIGRATIONS.filter((x) => x.version > from)) {
      await tx.script(m.sql);
      await tx.query('INSERT INTO schema_version (version, applied_at) VALUES ($1, $2)', [m.version, new Date().toISOString()]);
    }
    return Math.max(from, SCHEMA_VERSION);
  });
}

/** Startup check on a shared database: a clear error instead of failing on the first missing table. */
export async function checkSchema(d: Driver): Promise<number> {
  const v = await schemaVersion(d);
  if (v == null || v < SCHEMA_VERSION) {
    throw new Error(`Database schema is ${v == null ? 'missing' : `v${v}`}, the app needs v${SCHEMA_VERSION}: run \`pnpm db:migrate\``);
  }
  return v;
}
