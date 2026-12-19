// `<!-- auto:api -->`, in English (D07 is a submission draft): a one-page table of the MVP's API from apps/api/openapi.json: inputs, outputs, errors [ASM §8-D7].
type Schema = { $ref?: string; type?: string; properties?: Record<string, Schema>; required?: string[]; items?: Schema; enum?: string[] };
type Param = { name: string; in: string; required?: boolean };
type Op = {
  operationId?: string;
  summary?: string;
  'x-roles'?: string[];
  parameters?: Param[];
  requestBody?: { content?: Record<string, { schema?: Schema }> };
  responses?: Record<string, { description?: string; content?: Record<string, { schema?: Schema }> }>;
};
type Spec = {
  servers?: { url: string }[];
  'x-roles'?: string[];
  paths: Record<string, Record<string, Op>>;
  components?: { schemas?: Record<string, Schema> };
};

const MAX_PROPS = 5;

/** `AskResponse` {answer, numberIds, fallback}: a schema in a few words. */
function shape(s: Schema | undefined, spec: Spec): string {
  if (!s) return '—';
  const name = s.$ref?.split('/').pop();
  const real = name ? spec.components?.schemas?.[name] : s;
  const props = Object.keys(real?.properties ?? {});
  const req = new Set(real?.required ?? []);
  const list = props.slice(0, MAX_PROPS).map((p) => (req.has(p) ? p : `${p}?`));
  const more = props.length > MAX_PROPS ? ', …' : '';
  const body = props.length ? ` {${list.join(', ')}${more}}` : '';
  return `${name ? `\`${name}\`` : (real?.type ?? 'object')}${body}`;
}

/** (status, code) pairs of an operation's error responses: "403" + "FORBIDDEN_ROLE | CONSENT_REQUIRED". */
function errors(op: Op): string[] {
  return Object.entries(op.responses ?? {})
    .filter(([status]) => Number(status) >= 400)
    .flatMap(([status, r]) => (r.description ?? '').split('|').map((code) => `${status} ${code.trim()}`));
}

/** Errors per status, in order: "403 CONSENT_REQUIRED · 404 NOT_FOUND". */
const joinErrors = (pairs: string[]) => pairs.join(' · ') || '—';

export function apiTable(spec: Spec): string {
  const ops = Object.entries(spec.paths).flatMap(([path, methods]) => Object.entries(methods).map(([method, op]) => ({ path, method, op })));
  const all = ops.map((o) => errors(o.op));
  const common = all[0]?.filter((e) => all.every((list) => list.includes(e))) ?? [];
  const rows = ops.map(({ path, method, op }, i) => {
    const params = (op.parameters ?? []).filter((p) => p.in !== 'header');
    const input = [
      ...params.map((p) => `${p.in === 'path' ? '' : `${p.in} `}\`${p.name}${p.required ? '' : '?'}\``),
      ...(op.requestBody ? [`body ${shape(op.requestBody.content?.['application/json']?.schema, spec)}`] : []),
    ];
    const ok = Object.entries(op.responses ?? {}).find(([s]) => s.startsWith('2'));
    const output = ok ? `${ok[0] === '200' ? '' : `${ok[0]} `}${shape(ok[1].content?.['application/json']?.schema, spec)}` : '—';
    const own = all[i]!.filter((e) => !common.includes(e));
    return `| ${method.toUpperCase()} | \`${path}\` | ${op.summary ?? '—'} | ${(op['x-roles'] ?? []).join(', ') || '—'} | ${input.join(', ') || '—'} | ${output} | ${own.join('<br>') || '—'} |`; // one error per line in the cell
  });

  const base = spec.servers?.[0]?.url ?? '';
  const out = [
    `Base path \`${base}\`. Every request sends the \`X-Role\` header (${(spec['x-roles'] ?? []).join(', ')}); the "Roles" column lists the roles that may call it.` +
      ` Errors every endpoint can return: ${joinErrors(common)}. Error body: ${shape(spec.components?.schemas?.ApiError ? { $ref: '#/components/schemas/ApiError' } : undefined, spec)}, where \`error\` = \`{code, message, trace_id}\`.`,
    '',
    '| Method | Path | Purpose | Roles | Input | Output | Other errors |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
  ];

  // Which code each endpoint returns is in its "Other errors" cell; what each code means, and that the table is
  // generated, is D07's own text.
  return out.join('\n');
}
