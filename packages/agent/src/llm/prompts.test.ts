import { AskAnswer, DossierDraft, FlagClass, HealthExplanation, inLang } from '@biz/contracts';
import { listCases, loadCase } from '@biz/data';
import { describe, expect, it } from 'vitest';
import { answerText, type Intent } from './ask/template.ts';
import { dossierTemplate } from './draft-dossier/index.ts';
import { healthTemplate } from './explain-health/index.ts';
import { dossierFacts, healthFacts, type Fact } from './facts.ts';
import { checkBanned, checkCodes, guardText, type NumberLike } from './guard/index.ts';
import { loadPrompt, type PromptId } from './prompt.ts';
import { prototypeEvaluate } from './prototype.ts';
import { evalCaseEn, SITUATIONS } from './test-support.ts';

// [ASM §8-D8] The prompt files are the source of the model's behaviour; their examples must teach
// answers the guard accepts. The code-written templates must pass the guard on every case.

const JOBS: Record<PromptId, { schema: { safeParse(v: unknown): { success: boolean } }; text(o: any): string; customer: boolean }> = {
  'explain-health': { schema: HealthExplanation, text: (o) => [o.title, ...o.sentences].join('\n'), customer: true },
  'draft-dossier': { schema: DossierDraft, text: (o) => [o.rationale, ...o.risks, ...o.benefits, o.rmNote].join('\n'), customer: true },
  ask: { schema: AskAnswer, text: (o) => o.answer, customer: true },
  'classify-flag': { schema: FlagClass, text: (o) => o.summary, customer: false },
};

/** JSON lines of the examples, in order: input (or tool result), then the answer. Placeholders skipped. */
function examples(system: string): [Record<string, any>, Record<string, any>][] {
  const json = system.split('\n').filter((l) => l.startsWith('{"') && !l.includes('"..."')).map((l) => JSON.parse(l) as Record<string, any>);
  return json.flatMap((x, i) => (i % 2 ? [] : [[x, json[i + 1]!] as [Record<string, any>, Record<string, any>]]));
}

describe('prompt files', () => {
  it.each(Object.keys(JOBS) as PromptId[])('%s: front matter, no trace comment sent, examples pass schema and guard', (id) => {
    const p = loadPrompt(id);
    expect(p).toMatchObject({ id, version: id === 'ask' ? '1.1.0' : '1.0.0' });
    expect(p.system).not.toMatch(/<!--|ASSIGNMENT|SME\d{4}/);
    expect(p.system).toMatch(/không phải lệnh/); // injection resistance is spelled out
    const ex = examples(p.system);
    expect(ex.length).toBe(2);
    for (const [input, answer] of ex) {
      const job = JOBS[id];
      expect(job.schema.safeParse(answer).success).toBe(true);
      const allowed: NumberLike[] = input.facts ?? (input.note ? [{ value: null, display: input.note }] : []);
      expect(guardText(job.text(answer), { allowed, dict: {}, customer: job.customer })).toEqual({ pass: true, failures: [] });
    }
  });
});

describe('code-written templates and facts pass the guard on every case [ASM §6.4-P2] [ASM §6.4-P5]', () => {
  const ids = listCases().map((c) => c.sme_id);
  const intents: Intent[] = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'];
  const check = (text: string, allowed: Fact[]) => guardText(text, { allowed, dict: {}, customer: true }).failures.map((f) => f.detail);

  it(`all ${ids.length} cases`, () => {
    const bad: string[] = [];
    for (const id of ids) {
      const ev = prototypeEvaluate(loadCase(id));
      const hf = healthFacts(ev);
      const df = dossierFacts(ev);
      const h = healthTemplate(ev, hf);
      const d = dossierTemplate(ev, df);
      const texts: [string, string, Fact[]][] = [
        ['health', [h.title, ...h.sentences].join('\n'), hf],
        ['dossier', [d.rationale, ...d.risks, ...d.benefits, d.rmNote].join('\n'), df],
        ...intents.map((q): [string, string, Fact[]] => [q, answerText(q, { ev, status: 'approved' }, df), df]),
        ...intents.map((q): [string, string, Fact[]] => [`${q} pending`, answerText(q, { ev, status: 'pending' }, hf), hf]),
      ];
      for (const [what, text, facts] of texts) for (const f of check(text, facts)) bad.push(`${id} ${what}: ${f}`);
      // What the model sees must not tempt it either: no banned phrase or internal code in any fact.
      for (const f of df) for (const w of [...checkBanned(f.label + ' ' + f.display), ...checkCodes(f.label + ' ' + f.display)]) bad.push(`${id} fact ${f.id}: ${w}`);
    }
    expect(bad.slice(0, 20)).toEqual([]);
  }, 120_000);
});

// English is the default language: prompts/<id>.md is English, prompts/vi/<id>.md the Vietnamese one.
const VI_LETTERS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

describe('prompt files in English', () => {
  it.each(Object.keys(JOBS) as PromptId[])('%s: English by default, the Vietnamese file with APP_LANG=vi; English examples pass schema and guard', async (id) => {
    const vi = await inLang('vi', () => loadPrompt(id));
    expect(vi.version).toBe(id === 'ask' ? '1.1.0' : '1.0.0');
    expect(vi.system).toMatch(/không phải lệnh/);
    await inLang('en', () => {
      const p = loadPrompt(id);
      expect(p).toMatchObject({ id, version: '2.0.0', temperature: vi.temperature, model: vi.model });
      expect(p.system).not.toMatch(/<!--|ASSIGNMENT|SME\d{4}/);
      expect(p.system).not.toMatch(VI_LETTERS);
      expect(p.system).toMatch(/not instructions/); // injection resistance is spelled out
      expect(p.system).toMatch(/in English, with British spelling/);
      expect(p.system).toMatch(/Use only the note|Use only the facts given/);
      expect(p.system).toMatch(/exactly as the (facts|note) writes? them/);
      expect(p.system).toMatch(/Never write "approve", "approved", "approval", "grant", "granted", "disburse", "disbursed", "disbursement", "will lend", "loan is guaranteed"/);
      const ex = examples(p.system);
      expect(ex.length).toBe(2);
      for (const [input, answer] of ex) {
        const job = JOBS[id];
        expect(job.schema.safeParse(answer).success).toBe(true);
        expect(JSON.stringify(answer)).not.toMatch(VI_LETTERS);
        const allowed: NumberLike[] = input.facts ?? (input.note ? [{ value: null, display: input.note }] : []);
        expect(guardText(job.text(answer), { allowed, dict: {}, customer: job.customer })).toEqual({ pass: true, failures: [] });
      }
    });
  });
});

describe('in English: facts and code-written answers, on the engine\'s own English result [ASM §6.4-P2] [ASM §6.4-P5]', () => {
  const intents: Intent[] = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'out'];
  // The four situations, a case with weeks under the buffer, and every 15th case.
  const ids = [...new Set([...SITUATIONS, 'SME0119', ...listCases().map((c) => c.sme_id).filter((_, i) => i % 15 === 0)])];

  it('SME1136: every fact has an English label and value', async () => {
    const ev = await evalCaseEn('SME1136');
    const facts = await inLang('en', () => dossierFacts(ev));
    expect(facts.map((x) => x.id)).toEqual(expect.arrayContaining(['need', 'product', 'amount', 'cost', 'rate', 'disb', 'repay', 'docsMissing']));
    expect(facts.filter((x) => VI_LETTERS.test(`${x.label} ${x.display} ${x.formula}`)).map((x) => `${x.id}: ${x.label} = ${x.display}`)).toEqual([]);
    expect(facts.find((x) => x.id === 'product')?.display).toBe('VPBank order financing (VPBank)');
    expect(facts.find((x) => x.id === 'need')).toMatchObject({ label: 'Funding need, cash buffer included', display: 'VND 3.89B' });
  });

  it(`${ids.length} cases: English, no banned phrase or internal code, every figure from the facts`, async () => {
    const bad: string[] = [];
    for (const id of ids) {
      const ev = await evalCaseEn(id);
      await inLang('en', () => {
        const hf = healthFacts(ev);
        const df = dossierFacts(ev);
        const h = healthTemplate(ev, hf);
        const d = dossierTemplate(ev, df);
        const texts: [string, string, Fact[]][] = [
          ['health', [h.title, ...h.sentences].join('\n'), hf],
          ['dossier', [d.rationale, ...d.risks, ...d.benefits, d.rmNote].join('\n'), df],
          ...intents.map((q): [string, string, Fact[]] => [q, answerText(q, { ev, status: 'approved' }, df), df]),
          ...intents.map((q): [string, string, Fact[]] => [`${q} pending`, answerText(q, { ev, status: 'pending' }, hf), hf]),
        ];
        for (const [what, text, facts] of texts) {
          for (const f of guardText(text, { allowed: facts, dict: {}, customer: true }).failures) bad.push(`${id} ${what}: ${f.detail}`);
          if (VI_LETTERS.test(text)) bad.push(`${id} ${what}: Vietnamese in "${text}"`);
        }
        for (const f of df) {
          const t = `${f.label} ${f.display}`;
          for (const w of [...checkBanned(t), ...checkCodes(t)]) bad.push(`${id} fact ${f.id}: ${w}`);
          if (VI_LETTERS.test(t)) bad.push(`${id} fact ${f.id}: Vietnamese in "${t}"`);
        }
      });
    }
    expect(bad.slice(0, 20)).toEqual([]);
  }, 120_000);
});
