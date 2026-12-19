import { nameOf, type CaseStatus, type DocItem as DocItemSchema, type HealthResponse, type TracedNumber } from '@biz/contracts';
import type { z } from 'zod';
import type { Act, Dossier } from './planView.ts';

// The card at the top of Tổng quan: where the owner's file stands and what to do next [ASM §2-Q5] [ASM §AppC-N6].
// Named rules, no score: it counts only what the customer can do, and never says how the bank rates them
// [ASM §AppC-N12] [ASM §6.4-P2]. Before the RM's review it reads the five common documents only; the plan, the
// product's documents and the deadline come after approval [ASM §6.4-P1]. Actions are templates on data rows,
// nearest deadline first, three at most.

type Metrics = z.infer<typeof HealthResponse>['metrics'];
type DocItem = z.infer<typeof DocItemSchema>;

/** loan: a loan plan's documents; plan: the no-loan plan; none: no shortage; base: before the RM's review. */
export type FileKind = 'base' | 'loan' | 'plan' | 'none';
export type FileLevel = 'not' | 'near' | 'ready';
export type FileItem = { key: string; name: string; who: string; isDone: boolean; byBank: boolean };
export type Blocker = { k: 'overdue' | 'cic' | 'loss' | 'order'; n: number; gm?: number; opexR?: number };
export type FileAction =
  | { kind: 'doc'; key: string; title: string; who: string; due: string | null }
  | { kind: 'act'; key: string; title: string; detail: string; amount: TracedNumber | null; due: null }
  | { kind: 'submit'; key: string; due: string };
export type FileView = {
  kind: FileKind;
  /** Null for the no-loan plan and when there is no shortage: no file to send. */
  level: FileLevel | null;
  items: FileItem[];
  done: number;
  blockers: Blocker[];
  actions: FileAction[];
  /** Undone items beyond the three shown. */
  more: number;
  /** The latest day to send the file so the money arrives before the big payment. */
  due: string | null;
};

/** Customer missing items at which the file still reads "Gần sẵn sàng". */
export const NEAR_MAX = 2;
/** The accountant's check of the figures: done before Bizziz ran, so always done here. */
export const CHECK = 'check';
const MAX_ACTIONS = 3;

/** The bank gets it itself (statements from its own accounts, the CIC lookup the owner agreed to). */
export const byBank = (who: string) => /ngân hàng tự|\bbank\b.*\bitself\b/i.test(who);

/** A document's name in the app's language: the five common ones by their dataset code ("credit_file_items (dk_kd)"). */
export const docName = (d: Pick<DocItem, 'name' | 'src'>) => nameOf('doc', /credit_file_items \((\w+)\)/.exec(d.src)?.[1], d.name);

/** Ticks and keys go by the dataset's name; the screen shows `name` in the app's language. */
const docItem = (d: Pick<DocItem, 'name' | 'have' | 'who' | 'src'>, isTicked: (name: string) => boolean): FileItem => ({
  key: d.name, name: docName(d), who: d.who, byBank: byBank(d.who), isDone: d.have || byBank(d.who) || isTicked(d.name),
});

/** What stands in the way before any file goes in: facts the bank checks first [ASM §2-Q4] [ASM §AppC-N7]. */
export function blockersOf(an: Pick<Metrics, 'overdue' | 'cic' | 'structural' | 'gm' | 'opexR' | 'lossOrders'>): Blocker[] {
  const out: Blocker[] = [];
  if (an.overdue) out.push({ k: 'overdue', n: 1 });
  if (an.cic >= 2) out.push({ k: 'cic', n: an.cic });
  if (an.structural) out.push({ k: 'loss', n: 1, gm: an.gm, opexR: an.opexR });
  else if (an.lossOrders.length) out.push({ k: 'order', n: an.lossOrders.length });
  return out;
}

export const kindFor = (status: CaseStatus, d: Dossier | null): FileKind =>
  status !== 'approved' || !d ? 'base'
    : d.type === 'no_borrow' ? 'plan'
      : d.type === 'none' || d.type === 'none_thin' ? 'none'
        : 'loan';

export function fileOf(o: {
  status: CaseStatus;
  /** The five common documents (health.file.docs). */
  base: DocItem[];
  dossier: Dossier | null;
  /** The no-loan or keep-cash steps of the approved plan (actsOf). */
  acts: Act[];
  isTicked: (name: string) => boolean;
  isDone: (key: string) => boolean;
  metrics: Metrics;
}): FileView {
  const kind = kindFor(o.status, o.dossier);
  const d = kind === 'base' ? null : o.dossier;
  const check: FileItem = { key: CHECK, name: '', who: '', isDone: true, byBank: false };
  const due = kind === 'loan' ? d?.top?.latestSubmit ?? null : null;

  const items: FileItem[] = kind === 'plan'
    ? o.acts.map((a) => ({ key: a.key, name: a.title, who: '', isDone: o.isDone(a.key), byBank: false }))
    : [...(kind === 'loan' ? d!.docs : o.base).map((x) => docItem(x, o.isTicked)), check];
  const blockers = blockersOf(o.metrics);
  const missing = items.filter((i) => !i.isDone).length;

  const level: FileLevel | null = kind === 'plan' || kind === 'none' ? null
    : blockers.length ? 'not'
      : missing === 0 && kind === 'loan' && d?.top ? 'ready'
        : missing <= NEAR_MAX ? 'near'
          : 'not';

  const todo: FileAction[] = kind === 'plan' || kind === 'none'
    ? o.acts.filter((a) => !o.isDone(a.key)).map((a) => ({ kind: 'act', key: a.key, title: a.title, detail: a.detail, amount: a.amount, due: null }))
    : items.filter((i) => !i.isDone).map((i) => ({ kind: 'doc', key: i.key, title: i.name, who: i.who, due }));
  if (kind === 'loan' && due && missing === 0) todo.push({ kind: 'submit', key: 'submit', due });
  // Nearest deadline first; the rest keep the order of the checklist.
  const sorted = todo.map((a, i) => ({ a, i })).sort((x, y) => (x.a.due ?? '9999').localeCompare(y.a.due ?? '9999') || x.i - y.i).map((x) => x.a);

  return {
    kind, level, items, done: items.length - missing, blockers,
    actions: sorted.slice(0, MAX_ACTIONS), more: Math.max(0, sorted.length - MAX_ACTIONS), due,
  };
}
