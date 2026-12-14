// [ASM §6.4-P5] [ASM §Crit-SD] Every number the LLM writes must be one the code computed.
// A token matches when its text, read with its own precision and unit, equals an allowed value
// (raw value, or a number inside a display or formula string). Sign is ignored: "thiếu 4,96 tỷ"
// quotes the same figure as a balance of −4,96 tỷ.

export type NumberLike = { value: number | string | null; display: string; formula?: string };

type Num = { v: number; tol: number };

const DATE = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b|\b(\d{4})-(\d{2})-(\d{2})\b/g;
const CODE = /\b[A-Za-z]{1,5}(?:-[A-Za-z0-9]+)*-\d+\b|\bSME\d+\b|\bT\d{1,2}\b|\bB\(\w+\)/g; // KH-01, SME0009, T4, B(k): ids, not figures
const NUM = /(\d+(?:[.,]\d+)*)(\s*(?:tỷ|tỉ|triệu|nghìn|ngàn|tr|k|%)(?![\p{L}\p{N}]))?/giu;
const SCALE: Record<string, number> = { tỷ: 1e9, tỉ: 1e9, triệu: 1e6, tr: 1e6, nghìn: 1e3, ngàn: 1e3, k: 1e3, '%': 0.01 };

const pad = (s: string) => s.padStart(2, '0');

function dates(text: string): string[] {
  return [...text.matchAll(DATE)].map((m) => (m[4] ? `${m[6]}/${m[5]}/${m[4]}` : `${pad(m[1]!)}/${pad(m[2]!)}${m[3] ? `/${m[3]}` : ''}`));
}

/** "5.306.000.000" -> 5306000000 (VN thousands); "5,31" -> 5.31 (VN decimal); "5.31" -> 5.31. */
function readNumber(s: string): { v: number; step: number } {
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return { v: Number(s.replace(/\./g, '')), step: 1 };
  if (/^\d{1,3}(,\d{3}){2,}$/.test(s)) return { v: Number(s.replace(/,/g, '')), step: 1 };
  const t = s.replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return { v: Number.NaN, step: 1 };
  return { v: Number(t), step: 10 ** -(t.split('.')[1]?.length ?? 0) };
}

function numbers(text: string): { raw: string; n: Num }[] {
  const rest = text.replace(DATE, ' ').replace(CODE, ' ');
  return [...rest.matchAll(NUM)].map((m) => {
    const scale = SCALE[(m[2] ?? '').trim().toLowerCase()] ?? 1;
    const { v, step } = readNumber(m[1]!);
    return { raw: m[0].trim(), n: { v: v * scale, tol: (step * scale) / 2 + 1e-9 } };
  });
}

export function checkNumbers(text: string, allowed: NumberLike[]): string[] {
  const values: number[] = [];
  const days = new Set<string>();
  for (const a of allowed) {
    const strings = [a.display, a.formula ?? '', typeof a.value === 'string' ? a.value : ''];
    if (typeof a.value === 'number') values.push(a.value);
    for (const s of strings) {
      for (const d of dates(s)) {
        days.add(d);
        days.add(d.slice(0, 5));
        if (d.length > 5) values.push(Number(d.slice(6)));
      }
      for (const { n } of numbers(s)) values.push(n.v);
    }
  }
  const bad = dates(text).filter((d) => !days.has(d));
  for (const { raw, n } of numbers(text)) {
    const ok = Number.isFinite(n.v) && values.some((a) => Math.abs(Math.abs(a) - n.v) <= n.tol);
    if (!ok) bad.push(raw);
  }
  return bad;
}
