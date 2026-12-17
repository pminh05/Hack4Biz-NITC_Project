// GET /portfolio and the attention level on health [ASM §AppC-N1] [ASM §6.4-P3] [ASM §6.4-P1].
import { HealthResponse, PortfolioResponse } from '@biz/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { codeOf, testOrch, toPending, type TestOrch } from '../test-support.ts';

let o!: TestOrch;
afterEach(async () => {
  await o?.dispose();
  o = undefined as unknown as TestOrch;
});

describe('portfolio', () => {
  it('the RM book: every VPBank customer plus the market sample cases, cash reasons only before consent', async () => {
    o = await testOrch();
    const p = PortfolioResponse.parse(await o.portfolio('rm'));
    expect(p.rows).toHaveLength(353); // 350 chi_vpbank + SME0009, SME0007, SME0119
    expect(p).toMatchObject({ callDays: 7, watchDays: 90 });
    expect(p.rows.every((r) => !r.consented && r.docs === null && !r.attention.full && r.type === null)).toBe(true);
    expect(p.rows.map((r) => r.attention.level)).toEqual([...p.rows.map((r) => r.attention.level)].sort((a, b) => ['call', 'watch', 'ok'].indexOf(a) - ['call', 'watch', 'ok'].indexOf(b)));
    expect(await codeOf(() => o.portfolio('owner'))).toBe('FORBIDDEN_ROLE');
    expect(await codeOf(() => o.portfolio('ops'))).toBe('FORBIDDEN_ROLE');
  }, 60_000);

  it('a case waiting for review goes first, with its documents and the full reasons', async () => {
    o = await testOrch();
    await toPending(o, 'SME1136');
    const first = (await o.portfolio('rm')).rows[0]!;
    expect(first).toMatchObject({ sme_id: 'SME1136', status: 'pending', consented: true, type: 'borrow', docs: { have: 5, total: 5 } });
    expect(first.attention).toMatchObject({ level: 'watch', full: true });
    expect(first.attention.reasons.map((r) => r.k)).toEqual(['later', 'late']);
  }, 60_000);

  it('health: the RM reads the attention level, the customer only the documents on file', async () => {
    o = await testOrch();
    await toPending(o, 'SME1091');
    const rm = HealthResponse.parse(await o.health('SME1091', 'rm'));
    expect(rm.attention?.level).toBe('call');
    const owner = HealthResponse.parse(await o.health('SME1091', 'owner'));
    expect(owner.attention).toBeNull();
    expect(owner.file?.docs.length).toBe(5);
    expect(owner.file?.docs.every((d) => d.kind === 'Chung')).toBe(true);
  }, 60_000);
});
