import { lang } from '@biz/contracts';
import { Fragment, type ReactNode } from 'react';

// Copy in src/copy/vi.ts keeps its figures as {placeholders}, so a sentence can hold a <Num>.

const SLOT = /\{(\w+)\}/;

// English copy is a plain string ('{n} days'), so a count of 1 is made singular here.
const ONE = /\b1 (day|week|invoice|bill|document|month|order|way|product|customer)s\b/g;

/** 'Còn {n} ngày.' + { n: 21 } → 'Còn 21 ngày.'; in English '{n} days' + { n: 1 } → '1 day'. */
export function fill(s: string, vars: Record<string, string | number>): string {
  const out = s.split(SLOT).map((p, i) => (i % 2 ? String(vars[p] ?? '') : p)).join('');
  return lang() === 'en' ? out.replace(ONE, '1 $1') : out;
}

/** Like fill, but a slot can be any node, e.g. a <Num>. */
export function tpl(s: string, vars: Record<string, ReactNode>): ReactNode {
  return s.split(SLOT).map((p, i) => <Fragment key={i}>{i % 2 ? vars[p] : p}</Fragment>);
}
