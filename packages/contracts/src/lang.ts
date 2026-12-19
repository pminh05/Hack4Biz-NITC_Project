// The product's language. English first: every screen, engine sentence, LLM answer, date and amount is English
// unless the deployment sets APP_LANG=vi (server) and VITE_APP_LANG=vi (web). One language per deployment,
// because a run stores the sentences it wrote: switch language, then reset the demo data.

export type Lang = 'en' | 'vi';

let forced: Lang | undefined;

const fromEnv = (): Lang => ((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.APP_LANG === 'vi' ? 'vi' : 'en');

/** The language in force: the one set by `setLang`, else APP_LANG, else English. Read at call time. */
export const lang = (): Lang => forced ?? fromEnv();

/** Fix the language (the web app at start, tests); `undefined` goes back to APP_LANG. */
export const setLang = (l: Lang | undefined): void => {
  forced = l;
};

/** Text in both languages, read in the language in force: `const T = byLang({ en: {...}, vi: {...} })`, then `T().key`. */
export const byLang =
  <T>(t: Record<Lang, T>) =>
  (): T =>
    t[lang()];

/** Run `fn` in a language, then restore the previous one (tests). */
export async function inLang<R>(l: Lang, fn: () => R | Promise<R>): Promise<R> {
  const before = forced;
  forced = l;
  try {
    return await fn();
  } finally {
    forced = before;
  }
}
