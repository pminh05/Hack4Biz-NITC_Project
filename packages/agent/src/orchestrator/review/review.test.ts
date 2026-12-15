import { Edit } from '@biz/contracts';
import { loadCase } from '@biz/data';
import { afterEach, describe, expect, it } from 'vitest';
import { maskDict } from '../../llm/index.ts';
import { codeOf, testOrch, toPending, type TestOrch } from '../test-support.ts';
import { atom } from './index.ts';

let o!: TestOrch;
afterEach(async () => {
  await o?.dispose();
  o = undefined as unknown as TestOrch; // each test makes its own
});

describe('review, step 10 [ASM §6.4-P1] [ASM §AppC-S6]', () => {
  it('only the RM decides, only on a pending case; the action must be approve or return', async () => {
    o = await testOrch();
    await o.consent('SME0007', { cic: true, acct: true, inv: true }, 'owner');
    expect(await codeOf(() => o.review('SME0007', { action: 'approve' }, 'rm'))).toBe('INVALID_STATE'); // nothing to review yet
    await o.idle();
    await o.startRun('SME0007', {}, 'accountant');
    expect(await codeOf(() => o.review('SME0007', { action: 'approve' }, 'rm'))).toBe('INVALID_STATE'); // still running
    await o.idle();
    expect(await codeOf(() => o.review('SME0007', { action: 'approve' }, 'owner'))).toBe('FORBIDDEN_ROLE');
    expect(await codeOf(() => o.review('SME0007', { action: 'sign' as 'approve' }, 'rm'))).toBe('INVALID_INPUT');
    await o.review('SME0007', { action: 'approve' }, 'rm');
    expect(await codeOf(() => o.review('SME0007', { action: 'approve' }, 'rm'))).toBe('INVALID_STATE'); // already approved
  });

  it('without autoRerun a return stays "returned" until a new run', async () => {
    o = await testOrch({ autoRerun: false });
    await toPending(o, 'SME1301');
    expect(await codeOf(() => o.review('SME1301', { action: 'return', reason: 'Chưa thể phê duyệt' }, 'rm'))).toBe('INVALID_INPUT'); // the SME side reads it
    expect(await o.review('SME1301', { action: 'return', reason: 'Hộ kinh doanh: xác nhận lại nguồn trả nợ' }, 'rm')).toEqual({ status: 'returned' });
    expect(await o.caseView('SME1301', 'owner')).toMatchObject({ status: 'returned', adviceLocked: true, dossier: null });
    await o.startRun('SME1301', {}, 'accountant');
    await o.idle();
    expect((await o.caseView('SME1301', 'rm')).status).toBe('pending');
  });

  it('the RM note is an edit (before, after, who, when); never once approved; no loan wording', async () => {
    o = await testOrch();
    await toPending(o, 'SME0009');
    const e1 = Edit.parse(await o.note('SME0009', 'Cần khách xác nhận nguồn trả nợ', { role: 'rm', name: 'RM Tuấn (RM-07)' }));
    expect(e1).toMatchObject({ field: 'rmNote', before: '', after: 'Cần khách xác nhận nguồn trả nợ', by: 'RM Tuấn (RM-07)' });
    const e2 = await o.note('SME0009', 'Đã gọi khách, nguồn trả nợ khớp', 'rm');
    expect(e2.before).toBe(e1.after);
    expect(await codeOf(() => o.note('SME0009', 'Khoản vay đã được phê duyệt', 'rm'))).toBe('INVALID_INPUT');
    expect(await codeOf(() => o.note('SME0009', 'x', 'accountant'))).toBe('FORBIDDEN_ROLE');
    expect((await o.caseView('SME0009', 'rm')).edits.map((e) => e.after)).toEqual([e2.after, e1.after]);
    expect((await o.caseView('SME0009', 'owner')).edits).toEqual([]); // the owner reads the note in the dossier, not the log
    await o.review('SME0009', { action: 'approve' }, 'rm');
    expect((await o.dossier('SME0009', 'owner')).rmNote).toBe(e2.after);
    expect(await codeOf(() => o.note('SME0009', 'Sửa sau khi duyệt', 'rm'))).toBe('INVALID_STATE');
  });

  // P12 finding 14: a note or a return reason with a real name is stored with its code [ASM §6.4-P4].
  it('the note and the return reason are stored masked', async () => {
    o = await testOrch({ autoRerun: false });
    const id = 'SME1136';
    const [name, code] = Object.entries(maskDict(id)).find(([, v]) => v.startsWith('KH-'))!;
    await toPending(o, id);
    expect((await o.note(id, `Đã gọi ${name}, công nợ khớp`, 'rm')).after).toBe(`Đã gọi ${code}, công nợ khớp`);
    await o.review(id, { action: 'return', reason: `Xác nhận lại công nợ của ${name}` }, 'rm');
    const stored = JSON.stringify([await o.store.all('SELECT * FROM edits'), await o.store.all('SELECT * FROM reviews'), await o.store.all('SELECT * FROM step_traces'), await o.caseView(id, 'rm')]);
    expect(stored).not.toContain(name);
    expect(stored).toContain(`Xác nhận lại công nợ của ${code}`);
  });

  it('the RM edits no number: there is no API for it, and the dossier figures equal the run', async () => {
    o = await testOrch();
    await toPending(o, 'SME1136');
    const before = await o.dossier('SME1136', 'rm');
    await o.note('SME1136', 'Số tiền đề xuất 1 tỷ', 'rm'); // a note is text, it changes no figure
    const after = await o.dossier('SME1136', 'rm');
    expect({ ...after, rmNote: '' }).toEqual({ ...before, rmNote: '' });
  });

  it('atom: return without reason is 422, with reason reruns, approve unlocks', async () => {
    const out = (await atom.run({ smeId: 'SME0009', data: loadCase('SME0009'), params: {} })) as Record<string, unknown>;
    expect(out).toMatchObject({ noReason: 'REASON_REQUIRED', rerun: { status: 'running' }, approved: { status: 'approved' }, ownerSees: true });
  });
});
