import { describe, expect, it } from 'vitest';
import { loadCase } from '@biz/data';
import { resolveParams } from '../../../params.ts';
import { atom, scopeCase } from './index.ts';

const run = (id: string) => scopeCase(loadCase(id), resolveParams()).vpb;

describe('scope', () => {
  // [ASM §6.3] market case led by another bank: show the VPBank option and what would make it better.
  it('SME0009: P-VPB-REV eligible, compared with the lead', () => {
    const v = run('SME0009');
    expect(v?.status).toBe('eligible');
    expect(v?.e.id).toBe('P-VPB-REV');
    expect(v?.lead.id).toBe('P-MB-WC');
    if (v?.status === 'eligible') expect(v.better.length).toBeGreaterThan(0);
  });

  it('SME0004: VPBank option blocked, with the failing conditions', () => {
    const v = run('SME0004');
    expect(v?.status).toBe('blocked');
    if (v?.status === 'blocked') expect(v.blockers.length).toBeGreaterThan(0);
  });

  it('VPBank case SME1091: no separate VPBank alternative', () => {
    expect(run('SME1091')).toBeNull();
  });

  it('atom runs on its own', async () => {
    const out = await atom.run({ smeId: 'SME0009', data: loadCase('SME0009'), params: {} });
    expect(out?.status).toBe('eligible');
  });
});
