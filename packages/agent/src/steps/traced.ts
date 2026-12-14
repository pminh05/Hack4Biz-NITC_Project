// [ASM §6.4-P5] every figure the customer sees carries the rows and the formula behind it.
import type { TracedNumber } from '@biz/contracts';

export type From = TracedNumber['source'];

export const traced = (value: TracedNumber['value'], display: string, source: From, formula: string): TracedNumber => ({
  value,
  display,
  source,
  formula,
});
