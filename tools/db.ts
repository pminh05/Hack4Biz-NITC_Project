// The app's store from the command line. Prints a status line or an error code, never a URL, host or password.
//   pnpm db:migrate          apply missing migrations to the store the app would open (DATABASE_URL, else PGlite)
//   pnpm db:check            DATABASE_URL only: connect and print "connected, schema vN"
//   pnpm db:check --migrate  the same, after applying missing migrations
import { parseArgs } from 'node:util';
import { loadEnv } from '@biz/data';
import { migrate, openDriver, postgresTarget, schemaVersion, SCHEMA_VERSION, storeTarget, type Driver } from '../packages/agent/src/orchestrator/store/index.ts';

const { positionals, values } = parseArgs({ allowPositionals: true, options: { migrate: { type: 'boolean', default: false } } });
const command = positionals[0];

/** What may be shown of a failure: a driver or socket code, or our own config message (it names variables only). */
function code(e: unknown): string {
  const x = e as { code?: unknown; errno?: unknown; message?: string };
  if (typeof x.code === 'string' && x.code) return x.code;
  if (/^(DATABASE_\w+|PGlite) /.test(x.message ?? '')) return x.message!;
  return 'UNKNOWN';
}

async function main(): Promise<string> {
  loadEnv();
  if (command === 'migrate') {
    const target = storeTarget();
    const d = await openDriver(target);
    try {
      return `${target.kind}: schema v${await migrate(d)}`;
    } finally {
      await d.close();
    }
  }
  if (command !== 'check') throw Object.assign(new Error(), { code: 'USAGE: tsx tools/db.ts migrate | check [--migrate]' });
  const target = postgresTarget();
  if (!target) throw Object.assign(new Error(), { code: 'DATABASE_URL is not set (local PGlite needs no check)' });
  let d: Driver | undefined;
  try {
    d = await openDriver(target);
    await d.query('SELECT 1', []);
    const v = values.migrate ? await migrate(d) : await schemaVersion(d);
    if (v != null && v >= SCHEMA_VERSION) return `connected, schema v${v}`;
    process.exitCode = 2; // reachable, not ready: the app would refuse to start
    return `connected, schema ${v == null ? 'missing' : `v${v}`} (the app needs v${SCHEMA_VERSION}): run pnpm db:check --migrate`;
  } finally {
    await d?.close().catch(() => undefined);
  }
}

main().then(
  (line) => console.log(line),
  (e) => {
    console.error(`error: ${code(e)}`);
    process.exitCode = 1;
  },
);
