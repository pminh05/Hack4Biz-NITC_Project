// openapi.json is generated from the contracts and must stay in step with them (`pnpm --filter @biz/api openapi`).
import { readFileSync } from 'node:fs';
import { ENDPOINTS } from '@biz/contracts';
import { describe, expect, it } from 'vitest';
import { buildSpec, SPEC_FILE, specText } from './openapi.ts';

describe('openapi.json [ASM §8-D7]', () => {
  it('matches the contracts (regenerate with pnpm --filter @biz/api openapi)', () => {
    expect(readFileSync(SPEC_FILE, 'utf8').replace(/\r\n/g, '\n')).toBe(specText());
  });

  it('has one operation per endpoint, each with X-Role, and resolves every $ref', () => {
    const spec = buildSpec();
    const ops = Object.entries(spec.paths).flatMap(([path, m]) => Object.entries(m).map(([method, op]) => ({ path, method, op: op as { operationId: string; parameters: { name: string }[] } })));
    expect(ops.map((o) => o.op.operationId).sort()).toEqual(Object.keys(ENDPOINTS).sort());
    for (const o of ops) expect(o.op.parameters[0]?.name).toBe('X-Role');
    for (const [, name] of JSON.stringify(spec).matchAll(/#\/components\/schemas\/(\w+)/g)) expect(spec.components.schemas).toHaveProperty(name!);
  });
});
