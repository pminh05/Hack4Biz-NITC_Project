// Fastify app for /api/v1: the orchestrator over HTTP (P07). Roles from X-Role, contracts on the way in
// and out, one error shape. The orchestrator writes the audit of every state change, so routes do not.
import { randomUUID } from 'node:crypto';
import { createOrchestrator, OrchestratorError, type Orchestrator, type OrchestratorOptions } from '@biz/agent';
import { lang } from '@biz/contracts';
import Fastify from 'fastify';
import { installErrors } from './errors.ts';
import { register } from './route.ts';
import { ROUTES } from './routes/index.ts';

export const API_PREFIX = '/api/v1';

export type AppOptions = {
  /** Use this orchestrator (tests); it stays open when the app closes. */
  orchestrator?: Orchestrator | Promise<Orchestrator>;
  /** Or build one (dev server); closed with the app. */
  orchestratorOptions?: OrchestratorOptions;
  /** false: no logs (tests); a stream: where the log lines go (default stdout). */
  logger?: false | { stream: NodeJS.WritableStream };
};

// [ASM §6.4-P4] request lines carry method, path and role only: bodies are never logged.
const logger = (stream?: NodeJS.WritableStream) => ({
  level: process.env.LOG_LEVEL || 'info',
  ...(stream ? { stream } : {}),
  serializers: {
    req: (r: { method: string; url: string; headers: Record<string, unknown> }) => ({ method: r.method, url: r.url, role: r.headers['x-role'] }),
    res: (r: { statusCode: number }) => ({ statusCode: r.statusCode }),
  },
});

export function buildApp(opts: AppOptions = {}) {
  const owned = !opts.orchestrator;
  // Opening the store is async (and checks the schema): the routes wait for it, so app.ready() fails clearly.
  const orch = Promise.resolve(opts.orchestrator ?? createOrchestrator(opts.orchestratorOptions));
  const app = Fastify({ logger: opts.logger === false ? false : logger(opts.logger?.stream), genReqId: () => randomUUID() });

  // An empty JSON body reads as {} (curl -X POST); a malformed one is INVALID_INPUT.
  app.removeContentTypeParser('application/json');
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (_req, text, done) => {
    try {
      done(null, text === '' ? {} : JSON.parse(String(text)));
    } catch {
      done(new OrchestratorError('INVALID_INPUT', lang() === 'en' ? 'The body is not valid JSON' : 'Body không phải JSON hợp lệ'), undefined);
    }
  });
  app.addHook('onRequest', async (req, reply) => {
    reply.header('x-trace-id', req.id);
  });
  installErrors(app);
  app.register(async (api) => {
    const o = await orch;
    ROUTES.forEach((r) => register(api, o, r));
  }, { prefix: API_PREFIX });
  app.addHook('onClose', async () => {
    const o = owned && (await orch.catch(() => null));
    if (!o) return;
    await o.idle();
    await o.close();
  });
  return app;
}
