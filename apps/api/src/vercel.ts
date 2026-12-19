// Vercel entry (Build Output API, Node.js runtime): the Fastify app of app.ts as a (req, res) handler, one app
// per instance. `pnpm build:vercel` bundles this file into .vercel/output/functions/api.func/index.mjs with the
// dataset and the prompts next to it. Background runs are kept alive with waitUntil.
import { existsSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { waitUntil } from '@vercel/functions';
import { lang } from '@biz/contracts';
import { buildApp } from './app.ts';
import { originalUrl } from './vercel-url.ts';

const here = dirname(fileURLToPath(import.meta.url));
const dataset = join(here, 'dataset', 'data', 'working_capital.sqlite');
if (existsSync(dataset)) process.env.DATASET_PATH = dataset; // the copy bundled with the function
process.env.RUN_STEP_DELAY_MS ??= '150'; // short pacing: the function pays for every second a run takes

type App = ReturnType<typeof buildApp>;
let app: Promise<{ fastify: App }> | undefined; // boxed: a Fastify instance is itself a thenable

async function open() {
  // On Vercel the file system is read-only and each instance is short-lived: the store must be Postgres.
  if (process.env.VERCEL && !process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set: the cloud store is Supabase Postgres');
  const a = buildApp({ orchestratorOptions: { defer: (p) => waitUntil(p) } });
  await a.ready();
  return { fastify: a };
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  let a: App;
  try {
    a = (await (app ??= open())).fastify;
  } catch (e) {
    app = undefined; // the next request tries again
    // Store and config errors name the variable, never a value.
    console.error(JSON.stringify({ level: 'error', msg: 'API start failed', detail: (e as Error).message }));
    res.writeHead(503, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: { code: 'INTERNAL', message: lang() === 'en' ? 'The server is not ready; see the log' : 'Máy chủ chưa sẵn sàng, xem nhật ký', trace_id: '' } }));
    return;
  }
  req.url = originalUrl(req.url ?? '/');
  a.server.emit('request', req, res);
}
