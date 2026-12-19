// The floating demo button and its panel: presenter controls over both shells.
import type { Role } from '@biz/contracts';

export type CaseCopy = { tag: string; title: string; name: string; label: string; story: string };

export const demo = {
  badge: 'Demo',
  fab: 'Open the demo panel',
  fabTip: 'Demo: switch roles and sample cases. Drag to move the button.',
  panel: 'Demo panel',
  roleLabel: 'View as',
  roles: { owner: 'Business owner', accountant: 'Accountant', rm: 'VPBank RM', ops: 'Operations' } satisfies Record<Role, string>,
  caseLabel: 'Sample case',
  frameLabel: 'Frame',
  frames: { phone: 'Phone', web: 'Web' },
  reset: 'Reset',
  resetDone: 'Demo data reset.',
  playing: 'You are playing',
  story: 'Situation',
  hint: 'Every figure is computed by code from the sample data. Tap a figure with a dotted underline to see its source and how it is worked out.',
  /** A customer screen waiting on the other customer role ("View as Accountant"). */
  asRole: 'View as {role}',
  // PERSONA, CASE_LABEL, STORY of ref/prototype/main_logic.js
  cases: {
    SME0009: { tag: 'S1', title: 'Mr', name: 'Minh', label: 'Cash running short, several ways to borrow', story: 'A major payment is due on 25 Dec. He wants to know whether the company will run short of cash and, if he needs to borrow, which option to choose.' },
    SME1091: { tag: 'S2', title: 'Ms', name: 'Lan', label: 'Works only with VPBank', story: 'The company works only with VPBank. She wants to know whether she needs to borrow, and which VPBank product fits.' },
    SME0007: { tag: 'S3', title: 'Mr', name: 'Hùng', label: 'Ongoing losses, plans to borrow more', story: 'The account keeps draining. He plans to borrow more to ease the pressure.' },
    SME1136: { tag: 'S4', title: 'Ms', name: 'Hoa', label: 'Garment order needs funds before 23 Dec', story: 'She has just signed a large garment order and needs money to make it before 23 Dec; the buyer pays after delivery.' },
    SME1123: { tag: 'E1', title: 'Mr', name: 'Phong', label: 'Needs funds for a loss-making order', story: 'A new processing order has come in and needs funds before 23 Dec.' },
    SME0119: { tag: 'E2', title: 'Ms', name: 'Thảo', label: 'No shortfall, some weeks run low', story: 'She wants to be sure the business will not run short at year end, and is thinking of opening a loan just in case.' },
    SME1301: { tag: 'E3', title: 'Mrs', name: 'Sáu', label: 'Newly opened household business', story: 'A newly opened household business run by two people. She wants more capital to buy stock.' },
  } satisfies Record<string, CaseCopy>,
} as const;
