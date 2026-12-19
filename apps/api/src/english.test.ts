// English-first [docs/8. ENGLISH_COPY.md]: with English in force (the default), error messages over HTTP are English.
import { inLang } from '@biz/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { classify } from './errors.ts';
import { testApp, type TestApp } from './test-support.ts';

const VI = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

let t: TestApp | undefined;
afterEach(async () => t?.dispose());

describe('English error messages', () => {
  it('server, consent, role and route errors read in English', async () => {
    await inLang('en', async () => {
      expect(classify(new Error('boom')).message).toBe('Server error; look up the trace_id in the log');
      t = await testApp();
      const said = [
        await t.api('GET', '/cases/SME0009/health', 'owner'),
        await t.api('GET', '/cases/SME0009/health', null),
        await t.api('GET', '/cases/SME0009/snapshot', 'owner'),
        await t.api('GET', '/nowhere', 'owner'),
      ].map((r) => r.body?.error?.message as string);
      expect(said).toEqual([
        "There is no permission to use this case's data yet",
        'A valid X-Role header is missing (owner, accountant, rm, ops)',
        'Role owner cannot call snapshot',
        expect.stringMatching(/^No route GET /),
      ]);
      expect(said.filter((m) => VI.test(m))).toEqual([]);
    });
  });
});
