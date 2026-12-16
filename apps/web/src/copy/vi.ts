// Every Vietnamese string the app shows, one file per area under ./vi/, put back together as the one `vi`
// object every screen imports. Customer copy keeps the prototype voice: short, "anh/chị", no internal codes.
// [ASM §6.4-P2] never "phê duyệt", "được vay" or "giải ngân" on a customer screen (checked by vi.test.ts).
import { advice } from './vi/advice.ts';
import { app } from './vi/app.ts';
import { consoleCopy } from './vi/console.ts';
import { demo } from './vi/demo.ts';
import { review } from './vi/review.ts';
import { shared } from './vi/shared.ts';
import { shell } from './vi/shell.ts';

export type { CaseCopy } from './vi/demo.ts';

export const vi = {
  ...shared,
  demo,
  shell,
  app: { ...app, ...advice },
  console: { ...consoleCopy, review },
} as const;

export type AppScreen = keyof typeof vi.app.screens;
export type ConsoleScreen = keyof typeof vi.console.items;
