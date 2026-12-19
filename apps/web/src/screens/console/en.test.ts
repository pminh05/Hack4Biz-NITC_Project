import { findBanned, findCodes } from '@biz/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../copy/en.ts';

// The English console: its copy (RM and Ops screens, the review of a case) and `plain`, which reads the English
// engine's sentences with no internal code left [ASM §6.4-P2] [ASM §6.4-P4]. The suite runs in Vietnamese
// (vitest.config.ts), so the English `plain` is loaded with VITE_APP_LANG=en in a fresh module graph.

const VI_LETTER = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const NAMES = /Hùng|Thảo|Sáu|Tuấn/g;

/** Every string of a copy tree; a function by its source, so both sides of each `?:` are read. */
const strings = (x: unknown): string[] =>
  typeof x === 'string' ? [x]
    : typeof x === 'function' ? [String(x)]
      : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : [];

describe('English console copy', () => {
  const all = strings(en.console);

  it('has no Vietnamese, persona names aside', () => {
    expect(all.filter((s) => VI_LETTER.test(s.replace(NAMES, '')))).toEqual([]);
  });

  it('never says approve, grant, disburse or promises a loan', () => {
    expect(all.filter((s) => findBanned(s).length)).toEqual([]);
  });

  it('names the RM actions as the style sheet does', () => {
    expect(en.console.review.decision.approve).toBe('Send to customer');
    expect(en.console.review.decision.return).toBe('Return with a reason');
    expect(en.console.attention.levels).toEqual({ call: 'Call now', watch: 'Watch', ok: 'On track' });
  });
});

describe('plain in English', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  const WEEKS = [
    { k: 4, start: '2026-12-24', end: '2026-12-30' },
    { k: 21, start: '2027-04-22', end: '2027-04-28' },
  ];

  it('turns every code of an English engine sentence into words', async () => {
    vi.stubEnv('VITE_APP_LANG', 'en');
    vi.resetModules();
    const { setLang } = await import('@biz/contracts');
    const { plain } = await import('../../lib/words.ts');
    try {
      const said = [
        plain('Overdue invoice AR-SME0009-0003 from KH-01, due T4 (§AppA-7)', WEEKS),
        plain('SME0009 needs P-VPB-REV from T21; order DH-SME1136-01 is paid by NCC-02 (ASSUMPTION) §6.2', WEEKS),
        plain('min B(k) at T4 is below the buffer; AWAITING_RM; so_du_cuoi_vnd (4. DATA_MAPPING section 5)', WEEKS),
        plain('3 products excluded because of §AppA-1'),
      ];
      expect(said.flatMap(findCodes)).toEqual([]);
      expect(said.filter((s) => /\bP-|KH-|NCC-|_|B\(k\)|ASSUMPTION|DATA_MAPPING/.test(s))).toEqual([]);
      expect(said[0]).toBe('Overdue invoice from customer A, due in the week of 24 Dec–30 Dec');
      expect(said[1]).toContain('Minh');
      expect(said[1]).toContain("'s case needs Revolving working capital loan from the week of 22 Apr; order no. 1 is paid by supplier B (assumption)");
      expect(said[2]).toBe('lowest balance in the week of 24 Dec–30 Dec is below the cash buffer; waiting for the RM; week-end balance in the forecast file');
      expect(said[3]).toBe('3 products excluded because they are for registered companies only');
    } finally {
      setLang(undefined);
    }
  });
});
