// The copy every screen reads: English unless the build sets VITE_APP_LANG=vi. Imported before any screen, so it
// also sets the language of the shared wording and formats (`setLang` of @biz/contracts).
import { setLang, type Lang } from '@biz/contracts';
import { en } from './en.ts';
import { vi, type Copy } from './vi.ts';

export const LANG: Lang = import.meta.env.VITE_APP_LANG === 'vi' ? 'vi' : 'en';
setLang(LANG);

/** All copy in the app's language. */
export const ui: Copy = LANG === 'vi' ? vi : en;

export type { AppScreen, CaseCopy, ConsoleScreen, Copy } from './vi.ts';
