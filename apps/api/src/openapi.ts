// `pnpm --filter @biz/api openapi` writes apps/api/openapi.json (OpenAPI 3.1) from the zod schemas of
// @biz/contracts and the route table: raw material for the API spec deliverable [ASM §8-D7], not the spec.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as contracts from '@biz/contracts';
import { ENDPOINTS, ERROR_STATUS, Role, type ErrorCode } from '@biz/contracts';
import { z } from 'zod';
import { API_PREFIX } from './app.ts';
import type { Route } from './route.ts';
import { ROUTES } from './routes/index.ts';

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

/** Every zod schema exported by @biz/contracts, under its export name, so shared parts become $refs. */
function components() {
  const reg = z.registry<{ id: string }>();
  for (const [name, v] of Object.entries(contracts)) if (v instanceof z.ZodType && !reg.has(v)) reg.add(v, { id: name });
  const out = z.toJSONSchema(reg, { target: 'draft-2020-12', unrepresentable: 'any', uri: (id) => `#/components/schemas/${id}` });
  for (const s of Object.values(out.schemas)) delete s.$id, delete s.$schema;
  return { schemas: out.schemas, nameOf: (s: z.ZodType) => reg.get(s)?.id };
}

/** Only the schemas the paths reach, directly or through other schemas. */
function reachable(paths: unknown, schemas: Record<string, unknown>) {
  const keep = new Set<string>();
  const walk = (v: unknown) => {
    for (const m of JSON.stringify(v).matchAll(/#\/components\/schemas\/(\w+)/g)) {
      if (!keep.has(m[1]!)) keep.add(m[1]!), walk(schemas[m[1]!]);
    }
  };
  walk(paths);
  return Object.fromEntries(Object.entries(schemas).filter(([k]) => keep.has(k)).sort(([a], [b]) => (a < b ? -1 : 1)));
}

const inline = (s: z.ZodType) => {
  const { $schema: _, ...rest } = z.toJSONSchema(s, { unrepresentable: 'any' });
  return rest;
};

function operation(r: Route, nameOf: (s: z.ZodType) => string | undefined) {
  const def = ENDPOINTS[r.name];
  const schemaOf = (s: z.ZodType) => ref(nameOf(s) ?? 'unnamed');
  const shape = (s: z.ZodType | undefined) => (s instanceof z.ZodObject ? Object.entries(s.shape as Record<string, z.ZodType>) : []);
  const query = r.query ?? ('query' in def ? def.query : undefined);
  const parameters = [
    { name: 'X-Role', in: 'header', required: true, schema: ref('Role'), description: `Allowed: ${def.roles.join(', ')}` },
    ...shape('params' in def ? def.params : undefined).map(([name, s]) => ({ name, in: 'path', required: true, schema: inline(s) })),
    ...shape(query).map(([name, s]) => ({ name, in: 'query', required: !s.safeParse(undefined).success, schema: inline(s) })),
  ];
  const codes: ErrorCode[] = ['FORBIDDEN_ROLE', 'INVALID_INPUT', ...r.errors];
  const byStatus: Record<string, ErrorCode[]> = {};
  for (const c of codes) (byStatus[ERROR_STATUS[c]] ??= []).push(c);
  const errors = Object.fromEntries(Object.entries(byStatus).map(([status, cs]) => [status, {
    description: cs.join(' | '),
    content: { 'application/json': { schema: ref('ApiError') } },
  }]));
  return {
    operationId: r.name,
    summary: def.summary,
    'x-roles': def.roles,
    parameters,
    ...('body' in def ? { requestBody: { required: true, content: { 'application/json': { schema: schemaOf(def.body) } } } } : {}),
    responses: { 200: { description: 'OK', content: { 'application/json': { schema: schemaOf(def.response) } } }, ...errors },
  };
}

export function buildSpec() {
  const { schemas, nameOf } = components();
  const paths: Record<string, Record<string, unknown>> = {};
  for (const r of ROUTES) {
    const def = ENDPOINTS[r.name];
    (paths[def.path] ??= {})[def.method.toLowerCase()] = operation(r, nameOf);
  }
  return {
    openapi: '3.1.0',
    info: {
      title: 'Biziness API',
      version: '0.1.0',
      description: 'Generated from @biz/contracts by apps/api/src/openapi.ts. No disburse, sign or loan-approval endpoint.',
    },
    servers: [{ url: API_PREFIX }],
    'x-roles': Role.options,
    paths,
    components: { schemas: reachable(paths, schemas) },
  };
}

export const SPEC_FILE = fileURLToPath(new URL('../openapi.json', import.meta.url));
export const specText = () => `${JSON.stringify(buildSpec(), null, 2)}\n`;

const self = (p: string) => resolve(p).toLowerCase();
if (process.argv[1] && self(process.argv[1]) === self(fileURLToPath(import.meta.url))) {
  writeFileSync(SPEC_FILE, specText());
  console.log(`wrote ${SPEC_FILE}`);
}
