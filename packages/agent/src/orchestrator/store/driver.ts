// Two ways to reach the same Postgres SQL. `postgres` (porsager): Supabase through the transaction pooler,
// shared by every instance. PGlite: Postgres compiled to WASM in this process (local dev, tests), no network.
// Both are loaded on demand: in the cloud PGlite is loaded only for the self-test's scratch store.
import { mkdirSync } from 'node:fs';
import type { StoreTarget } from './config.ts';

export type Rows<T> = { rows: T[]; count: number };
export type Exec = {
  /** One statement with $1… parameters; count = rows changed (INSERT, UPDATE, DELETE). */
  query<T>(sql: string, args: unknown[]): Promise<Rows<T>>;
  /** Several statements, no parameters (DDL). */
  script(sql: string): Promise<void>;
};
export type Driver = Exec & {
  kind: StoreTarget['kind'];
  /** fn runs in one transaction on one connection: committed when it resolves, rolled back when it throws. */
  begin<T>(fn: (tx: Exec) => Promise<T>): Promise<T>;
  close(): Promise<void>;
};

/** `prepare` (PGlite in memory): run once on the process-wide template, e.g. the migrations, so each copy has it. */
export type Prepare = (d: Driver) => Promise<unknown>;
export const openDriver = (t: StoreTarget, prepare?: Prepare): Promise<Driver> =>
  t.kind === 'postgres' ? postgresDriver(t) : pgliteDriver(t.dir, prepare);

async function postgresDriver(t: Extract<StoreTarget, { kind: 'postgres' }>): Promise<Driver> {
  const { default: postgres } = await import('postgres');
  const options = { ...t.options, onnotice: () => undefined };
  const sql = t.url ? postgres(t.url, options) : postgres(options);
  type Conn = Pick<typeof sql, 'unsafe'>;
  const exec = (c: Conn): Exec => ({
    async query<T>(text: string, args: unknown[]) {
      const r = await c.unsafe(text, args as never[]);
      return { rows: [...r] as T[], count: r.count ?? 0 };
    },
    async script(text) {
      await c.unsafe(text).simple();
    },
  });
  return {
    kind: 'postgres', ...exec(sql),
    begin: <T>(fn: (tx: Exec) => Promise<T>) => sql.begin((tx) => fn(exec(tx))) as Promise<T>,
    close: () => sql.end({ timeout: 5 }),
  };
}

type PG = import('@electric-sql/pglite').PGlite;
type PGliteClass = typeof import('@electric-sql/pglite').PGlite;
// In-memory stores are copies of one template per process (and per prepare): initdb takes ~2 s, a copy ~0.2 s.
const templates = new Map<Prepare | undefined, Promise<Blob>>();

function template(PGlite: PGliteClass, prepare?: Prepare): Promise<Blob> {
  let t = templates.get(prepare);
  if (!t) {
    t = PGlite.create().then(async (db) => {
      await prepare?.(wrap(db));
      const blob = await db.dumpDataDir('none');
      await db.close();
      return blob;
    });
    t.catch(() => templates.delete(prepare)); // a failed start is not cached
    templates.set(prepare, t);
  }
  return t;
}

async function pgliteDriver(dir: string | null, prepare?: Prepare): Promise<Driver> {
  const { PGlite } = await import('@electric-sql/pglite').catch(() => {
    throw new Error('PGlite is not installed here: set DATABASE_URL to use Postgres');
  });
  if (!dir) return wrap(await PGlite.create({ loadDataDir: await template(PGlite, prepare) }));
  mkdirSync(dir, { recursive: true });
  return wrap(await PGlite.create(dir));
}

function wrap(db: PG): Driver {
  type Conn = Pick<PG, 'query' | 'exec'>;
  const exec = (c: Conn): Exec => ({
    async query<T>(text: string, args: unknown[]) {
      const r = await c.query<T>(text, args);
      return { rows: r.rows, count: r.affectedRows ?? 0 };
    },
    async script(text) {
      await c.exec(text);
    },
  });
  return {
    kind: 'pglite', ...exec(db),
    begin: (fn) => db.transaction((tx) => fn(exec(tx))),
    close: async () => {
      if (!db.closed) await db.close();
    },
  };
}
