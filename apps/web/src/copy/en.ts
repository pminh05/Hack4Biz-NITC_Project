// Every English string the app shows, one file per area under ./en/, the twin of vi.ts key for key (the `Copy`
// type checks it). English is the product's first language. Customer copy: short, plain, "you", no internal codes.
// [ASM §6.4-P2] never "approved", "granted" or "disbursed" on a customer screen (checked by en.test.ts).
import type { Copy } from './vi.ts';
import { advice } from './en/advice.ts';
import { app } from './en/app.ts';
import { consoleCopy } from './en/console.ts';
import { demo } from './en/demo.ts';
import { review } from './en/review.ts';
import { shared } from './en/shared.ts';
import { shell } from './en/shell.ts';

export const en: Copy = {
  ...shared,
  demo,
  shell,
  app: { ...app, ...advice },
  console: { ...consoleCopy, review },
};
