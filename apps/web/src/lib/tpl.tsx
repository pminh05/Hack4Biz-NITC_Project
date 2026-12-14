import { Fragment, type ReactNode } from 'react';

// Copy in src/copy/vi.ts keeps its figures as {placeholders}, so a sentence can hold a <Num>.

const SLOT = /\{(\w+)\}/;

/** 'Còn {n} ngày.' + { n: 21 } → 'Còn 21 ngày.' */
export function fill(s: string, vars: Record<string, string | number>): string {
  return s.split(SLOT).map((p, i) => (i % 2 ? String(vars[p] ?? '') : p)).join('');
}

/** Like fill, but a slot can be any node, e.g. a <Num>. */
export function tpl(s: string, vars: Record<string, ReactNode>): ReactNode {
  return s.split(SLOT).map((p, i) => <Fragment key={i}>{i % 2 ? vars[p] : p}</Fragment>);
}
