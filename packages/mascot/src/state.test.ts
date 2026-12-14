import { describe, expect, it } from 'vitest';
import { BIZZIZ_EVENTS, stateFor } from './state.ts';

describe('stateFor', () => {
  it.each([
    ['analyzing', 'working', 'neutral'],
    ['answering', 'thinking', 'neutral'],
    ['awaitingReview', 'waiting', 'neutral'],
    ['reviewed', 'done', 'happy'],
    ['blocked', 'blocked', 'neutral'],
  ] as const)('%s → %s, %s', (event, state, mood) => {
    expect(stateFor(event)).toEqual({ state, mood });
  });

  it('overview is idle, and happy only when there is no shortfall', () => {
    expect(stateFor('overview', { shortfall: false })).toEqual({ state: 'idle', mood: 'happy' });
    expect(stateFor('overview', { shortfall: true })).toEqual({ state: 'idle', mood: 'neutral' });
    expect(stateFor('overview')).toEqual({ state: 'idle', mood: 'neutral' });
  });

  it('covers exactly the 6 events of the plan', () => {
    expect(BIZZIZ_EVENTS).toHaveLength(6);
  });
});
