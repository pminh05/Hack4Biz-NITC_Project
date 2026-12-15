import { FlagResponse } from '@biz/contracts';
import { loadCase } from '@biz/data';
import { afterEach, describe, expect, it } from 'vitest';
import { maskDict } from '../../llm/index.ts';
import { ALL_SCOPES, codeOf, testOrch, type TestOrch } from '../test-support.ts';
import { atom } from './index.ts';

let o!: TestOrch;
afterEach(async () => {
  await o?.dispose();
  o = undefined as unknown as TestOrch; // each test makes its own
});

describe('flag [ASM §6.4-P1] [ASM §6.4-P4]', () => {
  // P12 finding 14: the text is stored masked, so neither the RM view nor the log holds the real name.
  it('stored masked, classified in the background, sent with the case to the RM', async () => {
    o = await testOrch();
    const id = 'SME1136';
    await o.consent(id, ALL_SCOPES, 'owner');
    const [name, code] = Object.entries(maskDict(id)).find(([, v]) => v.startsWith('KH-'))!;
    const text = `Số phải thu của ${name} bị ghi trùng một hóa đơn.`;
    const { flagId } = FlagResponse.parse(await o.flag(id, text, 'accountant'));
    // Never blocks: the run starts while the classification is still pending.
    expect((await o.startRun(id, {}, 'accountant')).status).toBe('running');
    await o.idle();
    const [f] = (await o.caseView(id, 'rm')).flags;
    expect(f).toMatchObject({ flagId, text: text.replace(name, code), category: 'so_lieu_sai', by: 'Kế toán' });
    expect(f!.summary).toContain(code);
    expect(JSON.stringify(await o.store.all('SELECT * FROM flags'))).not.toContain(name);
    expect((await o.caseView(id, 'accountant')).flags).toHaveLength(1);
    expect((await o.caseView(id, 'ops')).flags).toEqual([]);
    const log = JSON.stringify((await o.audit({ caseId: id })).events);
    expect(log).toContain(`Báo số liệu cần kiểm: Số phải thu của ${code}`);
    expect(log).not.toContain(name);
    expect((await o.queue()).cases.find((c) => c.sme_id === id)?.hasFlag).toBe(true);
  });

  it('empty text is INVALID_INPUT (422); only the accountant flags; consent first', async () => {
    o = await testOrch();
    expect(await codeOf(() => o.flag('SME0009', 'Số dư sai', 'accountant'))).toBe('CONSENT_REQUIRED');
    await o.consent('SME0009', ALL_SCOPES, 'owner');
    expect(await codeOf(() => o.flag('SME0009', '   ', 'accountant'))).toBe('INVALID_INPUT');
    expect(await codeOf(() => o.flag('SME0009', 'Số dư sai', 'rm'))).toBe('FORBIDDEN_ROLE');
  });

  it('atom: one flag and its class', async () => {
    const out = (await atom.run({ smeId: 'SME1136', data: loadCase('SME1136'), params: {} })) as { flags: { category: string }[] };
    expect(out.flags[0]!.category).toBe('so_lieu_sai');
  });
});
