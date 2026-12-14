import { describe, expect, it } from 'vitest';
import { loadCase } from '@biz/data';
import { resolveParams } from '../../../params.ts';
import { atom, recommendCase } from './index.ts';

const run = (id: string, patch = {}) => recommendCase(loadCase(id), resolveParams(patch));

describe('recommend', () => {
  // The sample outcomes of docs/plans/P03-engine.md. [ASM §7]
  it.each([
    ['SME0009', {}, 'borrow', 'P-MB-WC', 5_306_000_000],
    ['SME1091', {}, 'borrow', 'P-VPB-FACT', 4_035_000_000],
    ['SME0007', {}, 'no_borrow', null, null],
    ['SME1136', {}, 'borrow', 'P-VPB-PO', 3_890_000_000],
    ['SME1136', { submitDate: '2026-12-15' }, 'partial', 'P-VPB-REV', null],
    ['SME1123', {}, 'no_borrow', null, null],
    ['SME0119', {}, 'none_thin', null, null],
    ['SME1301', {}, 'no_borrow', null, null],
  ] as const)('%s %j: %s %s', (id, patch, type, top, amount) => {
    const r = run(id, patch);
    expect([r.type, r.top?.id ?? null]).toEqual([type, top]);
    if (amount) expect(r.top?.amount).toBe(amount);
  });

  // [ASM §AppC-N6] [ASM §5.1] each document says who gets it; each non-loan option needs the customer's confirmation.
  it('SME1136: product documents added, every item says who; non-loan options need confirmation', () => {
    const r = run('SME1136');
    expect(r.docs.some((d) => d.kind === 'Chung')).toBe(true);
    expect(r.docs.some((d) => d.kind.startsWith('Riêng'))).toBe(true);
    expect(r.docs.every((d) => d.who)).toBe(true);
    expect(r.nonLoan.length).toBeGreaterThan(0);
    expect(r.nonLoan.every((x) => x.confirm === 'Cần khách xác nhận')).toBe(true);
  });

  it('partial leaves the rest of the need to non-loan options', () => {
    const r = run('SME1136', { submitDate: '2026-12-15' });
    expect(r.remaining).toBe(r.cf.need - r.top!.amount);
    expect(r.remaining).toBeGreaterThan(0);
  });

  // [ASM §6.2-Recommend] "eligible for P-X if …": submitting on 20/12 makes every option late for SME0004.
  it('SME0004 submitted 20/12/2026: not_eligible with conditional advice', () => {
    const r = run('SME0004', { submitDate: '2026-12-20' });
    expect(r.type).toBe('not_eligible');
    expect(r.conditional[0]).toContain('kịp nếu nộp trước');
    expect(r.conditional).toContain('Đủ điều kiện P-CTG-SCF nếu khắc phục: bên mua chưa mở chương trình chuỗi (§AppA-7)');
  });

  it('atom runs on its own', async () => {
    const out = await atom.run({ smeId: 'SME1091', data: loadCase('SME1091'), params: {} });
    expect(out.top?.id).toBe('P-VPB-FACT');
  });
});
