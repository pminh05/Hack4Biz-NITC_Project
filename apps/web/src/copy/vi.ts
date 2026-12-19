// Every Vietnamese string the app shows, one file per area under ./vi/, put back together as the one `vi`
// object. Screens read `ui` from ./index.ts, which is this object or its English twin `en` (./en.ts).
// Customer copy keeps the prototype voice: short, "anh/chị", no internal codes.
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

/** The shape of the copy with its strings widened, so the English copy (en.ts) has exactly the same keys. */
export type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T extends (...a: infer A) => infer R
        ? (...a: A) => Widen<R>
        : T extends object
          ? { readonly [K in keyof T]: Widen<T[K]> }
          : T;

export type Copy = Widen<typeof vi>;
export type AppScreen = keyof typeof vi.app.screens;
export type ConsoleScreen = keyof typeof vi.console.items;
