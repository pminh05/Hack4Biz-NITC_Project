import type { Attention, AttentionLevel, AttentionReason } from '@biz/contracts';
import { Token } from '@astryxdesign/core/Token';
import type { ComponentProps, ReactNode } from 'react';
import type { z } from 'zod';
import { ui } from '../../copy/index.ts';
import { plainTrace } from '../../lib/plain.ts';
import { tpl } from '../../lib/tpl.tsx';
import { Num } from '../../parts/Num.tsx';

// "Mức cần chú ý" on the RM console: the level token and each named reason with its figure and source
// [ASM §AppC-N1] [ASM §6.4-P5]. The rows of a figure drop the record id [ASM §6.4-P4].

type Reason = z.infer<typeof AttentionReason>;
const A = ui.console.attention;
const COLOR: Record<AttentionLevel, ComponentProps<typeof Token>['color']> = { call: 'red', watch: 'yellow', ok: 'green' };

export const LevelToken = ({ level }: { level: AttentionLevel }) => <Token label={A.levels[level]} color={COLOR[level]} size="sm" />;

/** One reason in words, its figure clickable for "Con số này từ đâu?". */
export function reasonNode(r: Reason): ReactNode {
  const n = r.n && plainTrace(r.n, ui.app.caseRows);
  const k = r.k === 'loss' && n?.source.table === 'sales_orders' ? 'order' : r.k;
  if ((k === 'soon' || k === 'later') && n?.value === 0) return A.reasons.now;
  return tpl(A.reasons[k], { n: n && <Num value={n} label={A.reasons[k]} /> });
}

/** The reason that set the level, or the quiet line when there is none. */
export const mainReason = (a: z.infer<typeof Attention>): ReactNode => (a.reasons[0] ? reasonNode(a.reasons[0]) : A.none);
