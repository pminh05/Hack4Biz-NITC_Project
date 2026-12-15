import { describe, expect, it } from 'vitest';
import { createBudget } from './budget.ts';

describe('budget shared across instances [cost cap]', () => {
  it('sync() raises spent to what the store recorded, never lowers it', () => {
    const b = createBudget(1, 0.2);
    b.sync(0.5); // other instances spent more
    expect(b.spentUsd()).toBe(0.5);
    const settle = b.reserve()!;
    settle(0.1); // settled here, not stored yet
    b.sync(0.5);
    expect(b.spentUsd()).toBeCloseTo(0.6);
    b.sync(Number.NaN);
    expect(b.spentUsd()).toBeCloseTo(0.6);
  });

  it('at the cap recorded by another instance no request goes out', () => {
    const b = createBudget(1);
    expect(b.reserve()).not.toBeNull();
    const c = createBudget(1);
    c.sync(1);
    expect(c.reserve()).toBeNull();
  });
});
