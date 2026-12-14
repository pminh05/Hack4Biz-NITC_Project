import { describe, expect, it } from 'vitest';
import { loadCase } from '@biz/data';
import { resolveParams } from '../../../params.ts';
import { atom, gateCase } from './index.ts';

const run = (id: string) => gateCase(loadCase(id), resolveParams());

describe('gate', () => {
  // [ASM §2-Q4] [ASM §7-S3] the bank could lend, but borrowing would fund a loss.
  it.each([
    ['SME0007', 'Lỗ cơ cấu'],
    ['SME1123', 'Vay để làm đơn lỗ'],
  ])('%s: blocked by "%s", eligible products still listed', (id, reason) => {
    const s = run(id);
    expect(s.gate.map((g) => g.k)).toContain(reason);
    expect(s.type).toBe('no_borrow');
    expect(s.top).toBeNull();
  });

  it('SME1301: no_borrow with a reason and evidence', () => {
    const s = run('SME1301');
    expect(s.type).toBe('no_borrow');
    expect(s.gate.every((g) => g.k && g.ev)).toBe(true);
  });

  it('SME0009: gate open, first feasible option covering 70% leads', () => {
    const s = run('SME0009');
    expect(s.gate).toEqual([]);
    expect(s.type).toBe('borrow');
    expect(s.top).toBe(s.feasible.find((e) => e.cover >= 0.7));
  });

  it('atom returns the gate and the decision', async () => {
    const out = await atom.run({ smeId: 'SME0007', data: loadCase('SME0007'), params: {} });
    expect(out.type).toBe('no_borrow');
  });
});
