// Test support: the prototype engine, loaded the way ref/prototype/qa.js does, and the official practice set.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { datasetPath, repoRoot } from '@biz/data';

type Fn = (...args: never[]) => unknown;
export type Prototype = {
  DEFAULTS: object;
  evaluate(c: unknown, d: unknown, over?: object): Record<string, unknown>;
  vnd: Fn; short: Fn; dmy: Fn; pct: Fn;
};

/** ref/prototype/engine_body.js, read once per test file. */
export const prototype = (): Prototype =>
  new Function(readFileSync(join(repoRoot(), 'ref/prototype/engine_body.js'), 'utf8'))() as Prototype;

/** Rows of a practice_set CSV (only the first columns are safe: ly_do may hold commas). [ASM §AppA-RefCash] [ASM §AppA] */
export function practice(file: string): Record<string, string>[] {
  const text = readFileSync(join(dirname(datasetPath()), '..', 'practice_set', file), 'utf8');
  const [head, ...lines] = text.replace(/^﻿/, '').trim().split(/\r?\n/);
  const keys = head!.split(',');
  return lines.map((l) => {
    const v = l.split(',');
    return Object.fromEntries(keys.map((k, i) => [k, v[i] ?? '']));
  });
}

/** Keys this port adds that the prototype does not have: traced figures, and the RM attention thresholds in P. */
const ADDED = new Set(['traced', 'callDays', 'watchDays']);

/** A copy without the keys this port adds, to compare with the prototype's output. */
export function withoutTraced(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(withoutTraced);
  if (!x || typeof x !== 'object') return x;
  return Object.fromEntries(Object.entries(x).filter(([k]) => !ADDED.has(k)).map(([k, v]) => [k, withoutTraced(v)]));
}
