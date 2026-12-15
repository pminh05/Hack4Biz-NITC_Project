// [ASM §6.4-P5] [ASM §Crit-SD] Every number the LLM writes must be one the code computed.
// A token is read with its own precision and unit. It matches a number shown in a display or formula when it
// has the same precision (5,31 tỷ, 5.310 tr), or the raw value when it is at least as precise as that value's
// display (5.306.000.000 for 5,31 tỷ); so "5 tỷ" for 5,31 tỷ is a coarser, made-up figure. Sign is ignored:
// "thiếu 4,96 tỷ" quotes the same figure as a balance of −4,96 tỷ. Amounts in words have no source.

export type NumberLike = { value: number | string | null; display: string; formula?: string };

type Num = { v: number; step: number };

const DATE = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b|\b(\d{4})-(\d{2})-(\d{2})\b/g;
const CODE = /\b[A-Za-z]{1,5}(?:-[A-Za-z0-9]+)*-\d+\b|\bSME\d+\b|\bT\d{1,2}\b|\bB\(\w+\)/g; // KH-01, SME0009, T4, B(k): ids, not figures
const NUM = /(\d+(?:[.,]\d+)*)(\s*(?:tỷ|tỉ|triệu|nghìn|ngàn|tr|k|%)(?![\p{L}\p{N}]))?/giu;
const SCALE: Record<string, number> = { tỷ: 1e9, tỉ: 1e9, triệu: 1e6, tr: 1e6, nghìn: 1e3, ngàn: 1e3, k: 1e3, '%': 0.01 };
// "năm tỷ", "ba trăm triệu", "mười phần trăm", "vài tỷ", "chục triệu"; not "tỷ lệ", "tỷ trọng", "tỷ suất", "tỷ giá", "đầu tư".
const WORDS = /(?<![\p{L}\p{N}])(?<!đầu\s)(?:một|hai|ba|bốn|tư|năm|lăm|sáu|bảy|tám|chín|mười|mươi|mốt|trăm|nghìn|ngàn|rưỡi|chục|vài|mấy)\s+(?:tỷ|tỉ|triệu|nghìn|ngàn|phần\s+trăm|%)(?![\p{L}\p{N}])(?!\s+(?:lệ|trọng|suất|giá))/giu;

const pad = (s: string) => s.padStart(2, '0');

function dates(text: string): string[] {
  return [...text.matchAll(DATE)].map((m) => (m[4] ? `${m[6]}/${m[5]}/${m[4]}` : `${pad(m[1]!)}/${pad(m[2]!)}${m[3] ? `/${m[3]}` : ''}`));
}

/** "5.306.000.000" -> 5306000000 (VN thousands); "5,31" -> 5.31 (VN decimal); "5.31" -> 5.31. */
function readNumber(s: string): Num {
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
    return { raw: m[0].trim(), n: { v: v * scale, step: step * scale } };
  });
}

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol + 1e-9 * Math.max(1, Math.abs(b));
const sameStep = (a: number, b: number) => near(a, b, 0);

export function checkNumbers(text: string, allowed: NumberLike[]): string[] {
  const shown: Num[] = []; // numbers as written in a display or formula, with their precision
  const raw: Num[] = []; // exact values, with the precision of their display
  const days = new Set<string>();
  for (const a of allowed) {
    const mine: Num[] = [];
    for (const s of [a.display, a.formula ?? '', typeof a.value === 'string' ? a.value : '']) {
      for (const d of dates(s)) {
        days.add(d);
        days.add(d.slice(0, 5));
        if (d.length > 5) mine.push({ v: Number(d.slice(6)), step: 1 });
      }
      for (const { n } of numbers(s)) if (Number.isFinite(n.v)) mine.push(n);
    }
    shown.push(...mine);
    if (typeof a.value !== 'number') continue;
    const v = Math.abs(a.value);
    const steps = mine.filter((m) => near(m.v, v, m.step / 2)).map((m) => m.step);
    raw.push({ v, step: steps.length ? Math.min(...steps) : 1 });
  }
  const bad = [...dates(text).filter((d) => !days.has(d)), ...[...text.matchAll(WORDS)].map((m) => m[0])];
  for (const { raw: token, n } of numbers(text)) {
    const ok = Number.isFinite(n.v) && (
      shown.some((s) => sameStep(n.step, s.step) && near(n.v, s.v, s.step / 2)) ||
      raw.some((r) => n.step <= r.step + 1e-9 * r.step && near(n.v, r.v, n.step / 2)));
    if (!ok) bad.push(token);
  }
  return bad;
}
