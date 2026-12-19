// The chrome around the screens: the console rail and its phone header, the customer web header.

export const shell = {
  console: {
    badge: 'Console',
    nav: 'Console navigation',
    screens: 'Screens',
    users: {
      rm: { name: 'Tuấn', role: 'SME relationship manager', short: 'RM Tuấn' },
      ops: { name: 'Operations', role: 'Parameters, tests, log', short: 'Operations' },
    },
    // The five protections of every flow [ASM §6.4-P1…P5], folded at the foot of the rail.
    guards: {
      title: 'Customer protections',
      summary: (on: number, all: number) => `${on} of ${all} on`,
      items: [
        'The RM reviews the advice before the customer sees it',
        'No promise of a loan, no button to release funds or sign',
        "Ask the customer's permission before reading data",
        'Customer and supplier names and tax codes are hidden',
        'Every figure traces back to its source data',
      ],
    },
    /** Short labels for the phone's screen chips. */
    chips: { overview: 'Overview', queue: 'Portfolio', case: 'Open case', params: 'Parameters', tests: 'Tests', trace: 'Trace', log: 'Log' },
  },
  app: {
    notifications: 'Notifications',
  },
} as const;
