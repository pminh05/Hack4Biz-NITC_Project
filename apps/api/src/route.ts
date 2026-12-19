// One route = one ENDPOINTS entry of @biz/contracts plus a handler that only calls the orchestrator.
// register() checks the role (X-Role against the "Vai" column), parses params, query and body with the
// contract, and parses the handler's result with the contract's response before sending it.
import { OrchestratorError, type Orchestrator } from '@biz/agent';
import { CaseIdParam, ENDPOINTS, lang, Role, type ErrorCode } from '@biz/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';

export type EndpointName = keyof typeof ENDPOINTS;
type Def<N extends EndpointName> = (typeof ENDPOINTS)[N];
type Part<N extends EndpointName, K extends string, Else = undefined> = Def<N> extends { [P in K]: infer S extends z.ZodType } ? z.output<S> : Else;

/** Optional scope check on routes with no case in the path: a run of another case is NOT_FOUND [ASM §Crit-Penalty]. */
export const CaseScope = z.object({ caseId: CaseIdParam.shape.id.optional() });

export type Input<N extends EndpointName> = {
  role: Role;
  params: Part<N, 'params'>;
  query: Part<N, 'query', z.output<typeof CaseScope>>;
  body: Part<N, 'body'>;
  /** The body as sent (PUT /params passes it whole so unknown keys are refused, not stripped). */
  raw: unknown;
};
type Out<N extends EndpointName> = z.input<Def<N>['response']>;

export type Route = {
  name: EndpointName;
  /** Query schema when the contract has none (CaseScope on the run routes). */
  query?: z.ZodType;
  /** Codes this route can answer besides FORBIDDEN_ROLE and INVALID_INPUT (for openapi.json). */
  errors: ErrorCode[];
  handle: (o: Orchestrator, i: Input<EndpointName>) => unknown;
};

export const route = <N extends EndpointName>(
  name: N,
  errors: ErrorCode[],
  handle: (o: Orchestrator, i: Input<N>) => Out<N> | Promise<Out<N>>,
  query?: z.ZodType,
): Route => ({ name, errors, query, handle: handle as Route['handle'] });

const issues = (e: z.ZodError) => e.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');

function input(schema: z.ZodType | undefined, value: unknown) {
  if (!schema) return undefined;
  const r = schema.safeParse(value ?? {});
  if (!r.success) throw new OrchestratorError('INVALID_INPUT', issues(r.error));
  return r.data;
}

function roleOf(req: FastifyRequest, allowed: readonly Role[], name: string): Role {
  const r = Role.safeParse(req.headers['x-role']);
  const en = lang() === 'en';
  if (!r.success) throw new OrchestratorError('FORBIDDEN_ROLE', en ? 'A valid X-Role header is missing (owner, accountant, rm, ops)' : 'Thiếu header X-Role hợp lệ (owner, accountant, rm, ops)');
  if (!allowed.includes(r.data)) throw new OrchestratorError('FORBIDDEN_ROLE', en ? `Role ${r.data} cannot call ${name}` : `Vai ${r.data} không gọi được ${name}`);
  return r.data;
}

/** `/cases/{id}` → `/cases/:id` */
export const fastifyPath = (path: string) => path.replace(/\{(\w+)\}/g, ':$1');

export function register(app: FastifyInstance, o: Orchestrator, r: Route): void {
  const def: Def<EndpointName> = ENDPOINTS[r.name];
  app.route({
    method: def.method,
    url: fastifyPath(def.path),
    handler: async (req) => {
      const role = roleOf(req, def.roles, r.name);
      const i = {
        role,
        params: input('params' in def ? def.params : undefined, req.params),
        query: input(r.query ?? ('query' in def ? def.query : undefined), req.query),
        body: input('body' in def ? def.body : undefined, req.body),
        raw: req.body ?? {},
      } as Input<EndpointName>;
      const out = def.response.safeParse(await r.handle(o, i));
      if (!out.success) throw new Error(`${r.name} response breaks the contract: ${issues(out.error)}`);
      return out.data;
    },
  });
}
