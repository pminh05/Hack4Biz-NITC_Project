import { lang, type TracedItem, type TracedNumber } from '@biz/contracts';
import { ui } from '../../copy/index.ts';
import { dmy, short } from '../../lib/format.ts';
import { plainTrace } from '../../lib/plain.ts';
import { fill } from '../../lib/tpl.tsx';

// GET /snapshot items → the seven rows of the prototype's check screen, in plain words.
// Collateral, documents and the submit date are not rows here (the date has its own field).

export type CheckRow = { key: string; label: string; sub: string; value: TracedNumber };

const ORDER = ['b0', 'arOpen', 'apOpen', 'orders', 'unused', 'debt', 'cic'] as const;
type Key = (typeof ORDER)[number];

/** "Phải thu còn mở (10 hóa đơn, 2 quá hạn)" → "10 hóa đơn, 2 quá hạn"; no overdue part when 0 (", 0 overdue"). */
const inParens = (label: string) => /\(([^)]*)\)/.exec(label)?.[1]?.replace(/, 0 quá hạn$/, '').replace(/, 0 overdue$/, '') ?? '';

/** The credit line's total in the unused line's formula: "… hạn mức 1.234 ₫", in English its last "VND 1,234". */
const lineTotal = (formula: string) => (lang() === 'en' ? /VND ([\d,]+)(?!.*VND)/ : /hạn mức ([\d.]+) ₫/).exec(formula)?.[1];

/** The assessment date: the snapshot's submit date while it is still the team's default (evalDate). */
export function assessDate(items: readonly TracedItem[]): string | null {
  const d = items.find((i) => i.key === 'submitDate')?.value;
  return d?.source.column === 'evalDate' && typeof d.value === 'string' ? d.value : null;
}

export function checkRows(items: readonly TracedItem[], h: string, H: string): CheckRow[] {
  const byKey = new Map(items.map((i) => [i.key, i]));
  const date = assessDate(items);
  const subOf = (key: Key, item: TracedItem): string => {
    const tpl = ui.app.check.rows[key][1];
    if (key === 'b0') return date ? fill(tpl, { date: dmy(date) }) : '';
    if (key === 'arOpen' || key === 'apOpen') return fill(tpl, { text: inParens(item.label) });
    if (key === 'orders') return fill(tpl, { n: inParens(item.label) || '0' });
    if (key === 'unused') {
      const total = lineTotal(item.value.formula);
      return total ? fill(tpl, { total: short(Number(total.replace(/[.,]/g, ''))) }) : '';
    }
    if (key === 'cic') {
      const rest = item.value.display.split(' · ')[1] ?? '';
      return fill(tpl, { text: rest.charAt(0).toUpperCase() + rest.slice(1) });
    }
    return '';
  };
  return ORDER.flatMap((key) => {
    const item = byKey.get(key);
    if (!item) return [];
    const value = plainTrace(item.value, ui.app.caseRows);
    // "Nhóm 1 · không nợ quá hạn": the group is the figure, the rest goes under the label.
    const shown = key === 'cic' ? { ...value, display: value.display.split(' · ')[0]! } : value;
    return [{ key, label: fill(ui.app.check.rows[key][0], { h, H }), sub: subOf(key, item), value: shown }];
  });
}
