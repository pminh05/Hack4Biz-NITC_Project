import type { CaseStatus, RecoType } from '@biz/contracts';
import { Token } from '@astryxdesign/core/Token';
import { useEffect, type ComponentProps } from 'react';
import { ui } from '../../copy/index.ts';

type Color = ComponentProps<typeof Token>['color'];

const STATUS: Record<CaseStatus, Color> = {
  none: 'gray', consented: 'gray', running: 'blue', draft: 'blue', pending: 'yellow', approved: 'green', returned: 'red',
};
const TYPE: Record<RecoType, Color> = {
  borrow: 'green', partial: 'yellow', not_eligible: 'red', no_borrow: 'red', none: 'green', none_thin: 'blue',
};

/** Case status, in RM words ("Đã duyệt lời tư vấn", never a loan) [ASM §6.4-P2]. */
export const StatusToken = ({ status }: { status: CaseStatus }) => (
  <Token label={ui.console.status[status]} color={STATUS[status]} size="sm" />
);

/** Advice type: RM wording by default, the customer's own words with `customer`. */
export const TypeToken = ({ type, customer = false }: { type: RecoType; customer?: boolean }) => (
  <Token label={customer ? ui.console.review.preview.types[type] : ui.console.type[type]} color={TYPE[type]} size="sm" />
);

/** Pass / fail of a test or a guardrail check. */
export const PassToken = ({ pass }: { pass: boolean }) => (
  <Token label={pass ? ui.console.pass : ui.console.fail} color={pass ? 'green' : 'red'} size="sm" />
);

/** Calls `tick` every `ms` while `isActive` (a run in progress), so the screen follows Bizziz. */
export function usePoll(isActive: boolean, tick: () => void, ms = 1000) {
  useEffect(() => {
    if (!isActive) return;
    const t = setInterval(tick, ms);
    return () => clearInterval(t);
  }, [isActive, tick, ms]);
}
