// Every error leaves as `{ error: { code, message, trace_id } }` (ApiError of @biz/contracts); trace_id is
// the request id, also sent as the X-Trace-Id header. OrchestratorError carries its code and status.
import { isOrchestratorError } from '@biz/agent';
import { byLang, ERROR_STATUS, type ErrorCode } from '@biz/contracts';
import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

/** INTERNAL (500) is an unexpected fault (a bug), logged with its trace_id. */
type Code = ErrorCode;
type Failure = { status: number; code: Code; message: string };
const T = byLang({
  en: { invalid: 'Invalid request', internal: 'Server error; look up the trace_id in the log', route: (m: string, p: string) => `No route ${m} ${p}` },
  vi: { invalid: 'Yêu cầu không hợp lệ', internal: 'Lỗi máy chủ, xem nhật ký theo trace_id', route: (m: string, p: string) => `Không có đường dẫn ${m} ${p}` },
});

export function classify(e: unknown): Failure {
  if (isOrchestratorError(e)) return { status: e.status, code: e.code, message: e.message };
  const f = e as Partial<FastifyError>;
  // Fastify's own 4xx: malformed JSON, unsupported content type, body too large.
  if (typeof f.statusCode === 'number' && f.statusCode >= 400 && f.statusCode < 500) {
    return { status: ERROR_STATUS.INVALID_INPUT, code: 'INVALID_INPUT', message: f.message ?? T().invalid };
  }
  return { status: ERROR_STATUS.INTERNAL, code: 'INTERNAL', message: T().internal };
}

export const errorBody = (req: FastifyRequest, code: Code, message: string) => ({ error: { code, message, trace_id: req.id } });

export function installErrors(app: FastifyInstance): void {
  app.setErrorHandler((e: unknown, req: FastifyRequest, reply: FastifyReply) => {
    const f = classify(e);
    // [ASM §6.4-P4] code and message only: never a request body (questions, notes, flags may hold names).
    if (f.status >= 500) req.log.error({ code: f.code, detail: (e as Error)?.message }, 'request failed');
    else req.log.info({ code: f.code }, 'request refused');
    return reply.code(f.status).send(errorBody(req, f.code, f.message));
  });
  app.setNotFoundHandler((req, reply) => reply.code(404).send(errorBody(req, 'NOT_FOUND', T().route(req.method, req.url.split('?')[0]!))));
}
