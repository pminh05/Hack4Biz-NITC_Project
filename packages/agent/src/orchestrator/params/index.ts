// Block `params`: the ĐỀ XUẤT parameters [ASM §5.3], read and written with a history (params table,
// append-only). Out of range: INVALID_INPUT (422). impact() shows the advice type of the seven sample cases
// with the defaults and with the new values. Runs keep the params they used, so an approved run never changes.
import { byLang, ParamsPatch, type Atom, type CaseData, type Params } from '@biz/contracts';
import { DEFAULTS, resolveParams } from '../../../params.ts';
import { evaluate } from '../../steps/index.ts';
import type { Ctx } from '../context.ts';
import { allow, fail, invalidParams, type Actor, type Who } from '../errors.ts';
import type { Store } from '../store/index.ts';
import { SAMPLE_CASES, type ImpactRow } from '../types.ts';

type Key = keyof Params;
const KEYS = Object.keys(DEFAULTS) as Key[];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
// The console's log reads the English audit line as it is: "Changed parameter <key> to <json>".
const T = byLang({
  en: {
    object: 'Parameters must be an object',
    unknown: (keys: string) => `Unknown parameters: ${keys}`,
    changed: (k: string, v: string) => `Changed parameter ${k} to ${v}`,
  },
  vi: {
    object: 'Tham số phải là một object',
    unknown: (keys: string) => `Không có tham số: ${keys}`,
    changed: (k: string, v: string) => `Đổi tham số ${k} thành ${v}`,
  },
});

/** DEFAULTS with the latest stored value of each key. */
export async function currentParams(store: Store): Promise<Params> {
  const rows = await store.all<{ key: string; value: string }>('SELECT key, value FROM params WHERE id IN (SELECT MAX(id) FROM params GROUP BY key)');
  const over = Object.fromEntries(rows.filter((r) => KEYS.includes(r.key as Key)).map((r) => [r.key, JSON.parse(r.value)]));
  return resolveParams(over);
}

/** Current values and the defaults, so the console never keeps its own copy [ASM §5.3]. */
export async function getParams(ctx: Ctx, who: Who) {
  allow('getParams', who);
  return { params: await ctx.params(), defaults: resolveParams({}) };
}

/** Every change, newest first: key, value, who, when. */
export const paramsHistory = async (store: Store) =>
  (await store.all<{ key: string; value: string; changed_by: string; at: string }>('SELECT key, value, changed_by, at FROM params ORDER BY id DESC'))
    .map((r) => ({ key: r.key, value: JSON.parse(r.value) as unknown, changedBy: r.changed_by, at: r.at }));

export async function setParams(ctx: Ctx, patch: Record<string, unknown>, who: Who): Promise<{ params: Params; impact: ImpactRow[] }> {
  const a = allow('putParams', who);
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) fail('INVALID_INPUT', T().object);
  const unknown = Object.keys(patch).filter((k) => !KEYS.includes(k as Key));
  if (unknown.length) fail('INVALID_INPUT', T().unknown(unknown.join(', ')));
  const field = ParamsPatch.safeParse(patch);
  if (!field.success) invalidParams(field.error);
  const current = await ctx.params();
  let next: Params;
  try {
    next = resolveParams({ ...current, ...field.data });
  } catch (e) {
    invalidParams(e);
  }
  await write(ctx, next, a);
  return { params: next, impact: await impact(ctx, next) };
}

/** Stores each key of `next` that differs from the current params: one row and one audit line per key. */
async function write(ctx: Ctx, next: Params, a: Required<Actor>): Promise<Key[]> {
  return ctx.store.tx(async () => {
    const before = await ctx.params();
    const changed = KEYS.filter((k) => !same(before[k], next[k]));
    for (const k of changed) {
      await ctx.store.run('INSERT INTO params (key, value, changed_by, at) VALUES (?, ?, ?, ?)', k, JSON.stringify(next[k]), a.name, ctx.store.now());
      await ctx.store.audit({ actor: a.name, role: a.role, caseId: null, action: T().changed(k, JSON.stringify(next[k])) });
    }
    return changed;
  });
}

/** Back to DEFAULTS, as one change per key that differs. */
export const resetParams = (ctx: Ctx, who: Who) => setParams(ctx, { ...DEFAULTS }, who);

/** The demo bar's reset of every case also puts the params back to DEFAULTS, whatever the role pressing it. */
export const restoreDefaults = (ctx: Ctx, a: Required<Actor>): Promise<Key[]> => write(ctx, resolveParams({}), a);

const outcome = (data: CaseData, P: Params) => {
  const r = evaluate(data, P);
  return { type: r.type, topId: r.top?.id ?? null, need: r.cf.need };
};

/** One case's advice with the defaults and with P. */
export function impactOf(caseId: string, data: CaseData, P: Params): ImpactRow {
  const before = outcome(data, DEFAULTS), after = outcome(data, P);
  return { caseId, before, after, changed: !same(before, after) };
}

/** The seven sample cases, each evaluated on its own data [ASM §Crit-Penalty]. Default P: current params. */
export async function impact(ctx: Ctx, P?: Params): Promise<ImpactRow[]> {
  const p = P ?? (await ctx.params());
  return SAMPLE_CASES.map((id) => impactOf(id, ctx.loadCase(id), p));
}

// `pnpm atom impact --case SME1136 --params '{"submitDate":"2026-12-15"}'`: that case, defaults vs the patch.
export const atom: Atom<ImpactRow> = {
  name: 'impact',
  run: ({ smeId, data, params }) => impactOf(smeId, data, resolveParams(params)),
};
