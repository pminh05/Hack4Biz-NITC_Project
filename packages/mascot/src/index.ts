import { BIZZIZ_EVENTS, stateFor } from './state.ts';

export { Bizziz, BIZZIZ_COLORS, type BizzizProps } from './Bizziz.tsx';
export { bizziz } from './definition.ts';
export { BIZZIZ_EVENTS, stateFor, type BizzizEvent, type BizzizLook } from './state.ts';

/** `pnpm atom mascot` prints the event → pose table. */
export const atom = {
  name: 'mascot',
  run: () => [
    ...BIZZIZ_EVENTS.map((event) => ({ event, ...stateFor(event) })),
    { event: 'overview (no shortfall)', ...stateFor('overview', { shortfall: false }) },
  ],
};
