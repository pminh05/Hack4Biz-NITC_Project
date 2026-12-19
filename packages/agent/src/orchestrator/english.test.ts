// English-first [docs/8. ENGLISH_COPY.md]: every sentence the engine writes is English when the language in force is
// English, the default. Each demo case goes consent → run → the RM's review (sent to the customer); then every
// string the owner, the accountant, the RM and ops read is checked: no Vietnamese letter, no banned phrase, and no
// internal code in what the SME side receives. What the LLM layer writes (mock mode: its templates) is checked too.
import { findBanned, findCodes, inLang } from '@biz/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { testOrch, toPending, type TestOrch } from './test-support.ts';

const CASES = ['SME0009', 'SME1091', 'SME0007', 'SME1136', 'SME1123', 'SME0119', 'SME1301'] as const;
const VI = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

// Raw dataset fields keep the dataset's own (Vietnamese) words; the web names them.
const DATASET_KEYS = new Set(['nganh', 'tinh_thanh', 'loai_hinh', 'ten_san_pham', 'nha_cung_cap', 'ten_ho_so', 'loai_tsbd', 'industry', 'province']);
// Identifier keys code compares against (gate and non-loan keys); the screens map them to English titles.
const ID_PATHS = [/\.gate\.\d+\.k$/, /\.nonLoan\.\d+\.k$/];
// Enum values of the contract ('approved', 'approve'): API identifiers, not words anyone reads.
const ENUM_PATHS = [/\.status$/, /\.review\.action$/];
// Ids, codes and record references the SME side may receive as data (not as words).
const KEEP = new Set(['caseId', 'runId', 'code', 'id', 'key', 'table', 'column', 'smeId', 'productId', 'status', 'type', 'role', 'k']);

type Str = { path: string; key: string; text: string };

function strings(v: unknown, path = '$', key = '', out: Str[] = []): Str[] {
  if (typeof v === 'string') out.push({ path, key, text: v });
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${path}.${i}`, key, out));
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      if (DATASET_KEYS.has(k) || /_/.test(k)) continue;
      strings(x, `${path}.${k}`, k, out);
    }
  }
  return out;
}

const vietnamese = (all: Str[]) => all.filter((s) => VI.test(s.text) && !ID_PATHS.some((p) => p.test(s.path))).map((s) => `${s.path}: ${s.text}`);
const banned = (all: Str[]) => all.filter((s) => !ENUM_PATHS.some((p) => p.test(s.path))).flatMap((s) => findBanned(s.text).map((b) => `${s.path}: ${b} in "${s.text}"`));
// The accountant's snapshot is not cleaned on the server (in Vietnamese neither): the screen reads its source rows
// as a reference and drops the case id itself, so only those rows may hold it.
const RAW_ROWS = /^\$\.snapshot\..*\.source\.rows$/;
const codes = (all: Str[]) => all.filter((s) => !KEEP.has(s.key) && !RAW_ROWS.test(s.path)).flatMap((s) => findCodes(s.text).map((c) => `${s.path}: ${c} in "${s.text}"`));

let o!: TestOrch;
const seen: Record<string, { sme: Str[]; bank: Str[] }> = {};

beforeAll(async () => {
  await inLang('en', async () => {
    o = await testOrch();
    for (const id of CASES) {
      const runId = await toPending(o, id);
      const rm = { view: await o.caseView(id, 'rm'), dossier: await o.dossier(id, 'rm'), health: await o.health(id, 'rm') };
      await o.review(id, { action: 'approve' }, 'rm');
      await o.idle();
      const sme = await Promise.all((['owner', 'accountant'] as const).map(async (r) => ({
        view: await o.caseView(id, r), health: await o.health(id, r), dossier: await o.dossier(id, r),
      })));
      const snapshot = await o.snapshot(id, 'accountant');
      const trace = await o.runTrace(runId, id, 'ops');
      seen[id] = { sme: strings({ sme, snapshot }), bank: strings({ rm, trace, after: await o.caseView(id, 'rm') }) };
    }
    seen.book = {
      sme: strings(await o.queue('owner')),
      bank: strings({ queue: await o.queue('rm'), portfolio: await o.portfolio('rm'), audit: await o.audit({}, 'ops') }),
    };
  });
}, 600_000);

afterAll(async () => {
  await o?.dispose();
});

describe('English engine text [docs/8. ENGLISH_COPY.md]', () => {
  it.each([...CASES, 'book'])('%s: no Vietnamese, no banned phrase; the SME side gets no internal code', (id) => {
    const { sme, bank } = seen[id]!;
    expect(sme.length + bank.length).toBeGreaterThan(0);
    expect(vietnamese([...sme, ...bank])).toEqual([]);
    expect(banned([...sme, ...bank])).toEqual([]);
    expect(codes(sme)).toEqual([]);
  });
});
