import { ApiError, ENDPOINTS, type ErrorCode, type Role } from '@biz/contracts';
import type { z } from 'zod';
import { ui } from './copy/index.ts';

// Typed client for /api/v1 (P07), built from the ENDPOINTS table of @biz/contracts.
// Each call names one case at most [ASM §Crit-Penalty] and says who is acting with X-Role.

export const API_BASE = '/api/v1';

export type EndpointName = keyof typeof ENDPOINTS;
type Def<N extends EndpointName> = (typeof ENDPOINTS)[N];
type In<N extends EndpointName, K extends string> = Def<N> extends { [P in K]: infer S extends z.ZodType } ? z.input<S> : never;

/** What a call needs: the acting role, plus path params, body and query when the endpoint has them. */
export type Args<N extends EndpointName> = { role: Role } & (Def<N> extends { params: z.ZodType } ? { params: In<N, 'params'> } : unknown) &
  (Def<N> extends { body: z.ZodType } ? { body: In<N, 'body'> } : unknown) &
  (Def<N> extends { query: z.ZodType } ? { query?: In<N, 'query'> } : unknown);

export type Res<N extends EndpointName> = z.output<Def<N>['response']>;

export type FailCode = ErrorCode | 'NETWORK' | 'BAD_RESPONSE' | 'UNKNOWN';

/** Any failed call. `message` is the sentence to show, in the app's language. */
export class ApiFailure extends Error {
  constructor(
    readonly code: FailCode,
    readonly status = 0,
    readonly traceId?: string,
  ) {
    super(ui.errors[code]);
    this.name = 'ApiFailure';
  }
}

export const messageOf = (e: unknown): string => (e instanceof ApiFailure ? e.message : ui.errors.UNKNOWN);

type Loose = { params?: Record<string, string>; body?: unknown; query?: Record<string, string | undefined> };

/** `/cases/{id}/health` + `{ id: 'SME0009' }` → `/api/v1/cases/SME0009/health` (with the query, if any). */
export function urlFor(name: EndpointName, { params = {}, query }: Loose = {}): string {
  const path = ENDPOINTS[name].path.replace(/\{(\w+)\}/g, (_, k: string) => encodeURIComponent(params[k] ?? ''));
  const qs = new URLSearchParams(Object.entries(query ?? {}).filter((e): e is [string, string] => e[1] !== undefined));
  return API_BASE + path + (qs.size ? `?${qs}` : '');
}

/** Call one endpoint; the response is checked against its contract schema. Throws ApiFailure. */
export async function call<N extends EndpointName>(name: N, args: Args<N>): Promise<Res<N>> {
  const def = ENDPOINTS[name];
  const { role, body } = args as Args<N> & Loose;
  const hasBody = 'body' in def;
  let res: Response;
  try {
    res = await fetch(urlFor(name, args as Loose), {
      method: def.method,
      headers: { 'X-Role': role, ...(hasBody ? { 'Content-Type': 'application/json' } : {}) },
      body: hasBody ? JSON.stringify(body ?? {}) : undefined,
    });
  } catch {
    throw new ApiFailure('NETWORK');
  }
  const json: unknown = await res.json().catch(() => undefined);
  if (!res.ok) {
    const err = ApiError.safeParse(json);
    if (err.success) throw new ApiFailure(err.data.error.code, res.status, err.data.error.trace_id);
    // No API error body: the proxy or a static server answered, so the API is not there.
    throw new ApiFailure(res.status >= 500 || res.status === 404 ? 'NETWORK' : 'UNKNOWN', res.status);
  }
  const out = def.response.safeParse(json);
  if (!out.success) throw new ApiFailure('BAD_RESPONSE', res.status);
  return out.data as Res<N>;
}
