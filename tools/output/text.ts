// Pure Markdown text transforms behind `pnpm output` (docs/output/README.md, section "Cách sửa") [ASM §8].
// Everything works on whole lines and leaves fenced code alone, so a prompt or a JSON sample is never rewritten.

/** A spot the team still has to fill: `[ĐIỀN: …]`. */
export const BLANK = /\[ĐIỀN:[^\]]*\]/g;
/** `{{key}}`, substituted at export, never in the source. */
export const VAR = /\{\{\s*([\w.-]+)\s*\}\}/g;
/** Highlight on / off, wrapped around blanks and unknown variables; each renderer turns them into yellow. */
export const MARK_ON = '\uE000';
export const MARK_OFF = '\uE001';
const GONE = '\uE002'; // a removed trace link, until the line is tidied

const FENCE = /^\s*(`{3,}|~{3,})/;

/** For each line: does it belong to a fenced code block (fence lines included)? */
export function fenceMask(lines: string[]): boolean[] {
  let open = '';
  return lines.map((l) => {
    const m = FENCE.exec(l);
    if (open) {
      if (m && m[1]![0] === open[0] && m[1]!.length >= open.length && l.trim() === m[1]) open = '';
      return true;
    }
    if (m) open = m[1]!;
    return Boolean(m);
  });
}

/** Rewrites each line outside fenced code (the result may hold several lines). */
export function mapLines(md: string, fn: (line: string, i: number) => string): string {
  const lines = md.split('\n');
  const code = fenceMask(lines);
  return lines.map((l, i) => (code[i] ? l : fn(l, i))).join('\n');
}

/** Rewrites the prose: fenced blocks and inline code spans stay as they are. */
export function mapProse(md: string, fn: (s: string) => string): string {
  const lines = md.split('\n');
  const code = fenceMask(lines);
  const out: string[] = [];
  let buf: string[] = [];
  const flush = () => {
    if (!buf.length) return;
    const spans: string[] = [];
    const hidden = buf.join('\n').replace(/(`+)[^`\n][^\n]*?\1(?!`)/g, (m) => `\uE100${spans.push(m) - 1}\uE101`);
    out.push(fn(hidden).replace(/\uE100(\d+)\uE101/g, (_, n: string) => spans[Number(n)]!));
    buf = [];
  };
  lines.forEach((l, i) => {
    if (code[i]) {
      flush();
      out.push(l);
    } else buf.push(l);
  });
  flush();
  return out.join('\n');
}

const QUOTE = /^\s*>/;
const HINT = /^\s*>\s*💡/;

/** Lines of team hints: a blockquote whose first line starts with `> 💡`, the whole contiguous quote. */
export function hintMask(lines: string[]): boolean[] {
  const code = fenceMask(lines);
  const hint = lines.map(() => false);
  for (let i = 0; i < lines.length; i++) {
    const first = !code[i] && HINT.test(lines[i]!) && !(i > 0 && !code[i - 1] && QUOTE.test(lines[i - 1]!));
    if (!first) continue;
    for (; i < lines.length && !code[i] && QUOTE.test(lines[i]!); i++) hint[i] = true;
    i--;
  }
  return hint;
}

/** Drops the hints, and the blank line a dropped hint would leave doubled. */
export function removeHints(md: string): string {
  const lines = md.split('\n');
  const hint = hintMask(lines);
  const out: string[] = [];
  lines.forEach((l, i) => {
    if (hint[i]) return;
    if (l.trim() === '' && i > 0 && hint[i - 1] && (out.at(-1) ?? '').trim() === '') return;
    out.push(l);
  });
  return out.join('\n');
}

const HEADING = /^(#{1,6})(?=\s)/;

/** Headings moved `by` levels (clamped to 1–6). */
export const shiftHeadings = (md: string, by: number) =>
  mapLines(md, (l) => l.replace(HEADING, (h) => '#'.repeat(Math.min(6, Math.max(1, h.length + by)))));

const INCLUDE = /^\s*<!--\s*include:\s*(.+?)\s*-->\s*$/;
export const includeOf = (line: string) => INCLUDE.exec(line)?.[1] ?? null;

/**
 * Replaces each `<!-- include: FILE -->` line with that file, hints removed, its top heading one level below the
 * nearest heading above the include (`##` section → the file's `#` becomes `###`). `read` returns null when missing.
 */
export function expandIncludes(md: string, read: (name: string) => string | null, seen: string[] = []): string {
  let parent = 0;
  return mapLines(md, (l) => {
    const h = HEADING.exec(l);
    if (h) parent = h[1]!.length;
    const name = includeOf(l);
    if (!name) return l;
    const body = seen.includes(name) ? null : read(name);
    if (body === null) return `${MARK_ON}[không ghép được: ${name}]${MARK_OFF}`;
    const inner = removeHints(expandIncludes(body, read, [...seen, name]));
    const lines = inner.split('\n');
    const code = fenceMask(lines);
    const top = Math.min(7, ...lines.filter((_, i) => !code[i]).map((x) => HEADING.exec(x)?.[1]!.length ?? 7));
    return top === 7 ? inner : shiftHeadings(inner, parent + 1 - top);
  });
}

/** Drops HTML comments (auto and include markers, notes to the team) outside code. */
export const stripComments = (md: string) => mapProse(md, (s) => s.replace(/<!--[\s\S]*?-->/g, ''));

/**
 * Known variables substituted everywhere (code too: `git checkout {{commit}}`); an unknown one stays visible,
 * highlighted, outside fenced code. Returns the unknown keys.
 */
export function substituteVars(md: string, vars: Record<string, string>): { text: string; unknown: string[] } {
  const unknown: string[] = [];
  const lines = md.split('\n');
  const code = fenceMask(lines);
  const text = lines
    .map((l, i) =>
      l.replace(VAR, (m, k: string) => {
        if (Object.hasOwn(vars, k)) return vars[k]!;
        if (code[i]) return m;
        unknown.push(k);
        return MARK_ON + m + MARK_OFF;
      }),
    )
    .join('\n');
  return { text, unknown };
}

/** Wraps each blank in the highlight marks (prose only). */
export const markBlanks = (md: string) => mapProse(md, (s) => s.replace(BLANK, (m) => MARK_ON + m + MARK_OFF));

const TRACE = /\[(?:ASM\s+)?(§[^\]]+)\]\((?:<[^>]*>|[^)\s]*)\)/g;
const LINK = /(!?)\[([^\]]*)\]\((<[^>]*>|[^)\s]*)(?:\s+"[^"]*")?\)/g;
const EXTERNAL = /^(https?:|mailto:)/i;

/**
 * Links for judges who don't have the repo: a trace link becomes its code (`§8-D1`, "ASM " dropped) or goes
 * entirely when `showTrace` is false; other repo links become their text; http(s) and images stay.
 */
export function exportLinks(md: string, showTrace: boolean): string {
  const t = showTrace ? mapProse(md, (s) => s.replace(TRACE, (_, code: string) => code)) : dropTrace(md);
  return mapProse(t, (s) =>
    s.replace(LINK, (m, bang: string, text: string, href: string) => (bang || EXTERNAL.test(href.replace(/^</, '')) ? m : text)),
  );
}

/** Removes every trace link (`show_trace` = `no`). */
export const dropTrace = (md: string) => mapProse(md, (s) => tidyGone(s.replace(TRACE, GONE)));

/** Relative links and images re-pointed by `rebase` (D10 is pasted into the root README); external and #anchors stay. */
export function rebaseLinks(md: string, rebase: (href: string) => string): string {
  return mapProse(md, (s) =>
    s.replace(LINK, (m, bang: string, text: string, href: string) => {
      const h = href.replace(/^<(.*)>$/, '$1');
      return EXTERNAL.test(h) || h.startsWith('#') ? m : `${bang}[${text}](${rebase(h)})`;
    }),
  );
}

/** After removed trace links: no empty brackets, dangling commas or double spaces. */
function tidyGone(s: string): string {
  const g = (src: string) => new RegExp(src.replaceAll('Z', GONE), 'g');
  return s
    .split('\n')
    .map((l) => {
      if (!l.includes(GONE)) return l;
      return l
        .replace(g('Z(?:\\s*(?:[,;]|và)\\s*Z)+'), GONE)
        .replace(g('[(\\[]\\s*Z\\s*[)\\]]'), '')
        .replace(g('^([ \\t]*(?:[-*+>][ \\t]+|\\d+[.)][ \\t]+)?)Z[ \\t]*'), '$1')
        .replace(g('[ \\t]*[,;]?[ \\t]*Z'), '')
        .replace(/\(\s+/g, '(')
        .replace(/\s+\)/g, ')')
        .replace(/(\S)[ \t]+(?=[.,;:!?])/g, '$1')
        .replace(/(\S)[ \t]{2,}/g, '$1 ')
        .trimEnd();
    })
    .join('\n');
}
