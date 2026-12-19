// Block `consent`, step 1: the owner agrees to the CIC lookup and the use of account and invoice data.
// Without it no data of the case is read [ASM §6.4-P3]. A second consent is INVALID_STATE (409).
import { byLang, type Atom } from '@biz/contracts';
import { demoTime } from '../clock.ts';
import type { Ctx } from '../context.ts';
import { allow, fail, type Who } from '../errors.ts';
import type { CaseState } from '../store/index.ts';
import type { Consent, ConsentScopes } from '../types.ts';

const CASE_ID = /^SME\d{4}$/;
const T = byLang({
  en: {
    badId: (id: string) => `Invalid case id: ${id}`,
    noCase: (id: string) => `No case ${id}`,
    again: 'This case already has permission to use its data',
    scopes: 'All three are needed: the CIC check, accounts and invoices',
    audit: 'Allowed the CIC check and the use of data (CIC, accounts, invoices)',
    required: "There is no permission to use this case's data yet",
  },
  vi: {
    badId: (id: string) => `Mã hồ sơ không hợp lệ: ${id}`,
    noCase: (id: string) => `Không có hồ sơ ${id}`,
    again: 'Hồ sơ đã có đồng ý dữ liệu',
    scopes: 'Cần đồng ý đủ ba phạm vi: tra CIC, tài khoản, hóa đơn',
    audit: 'Đồng ý tra CIC và dùng dữ liệu (CIC, tài khoản, hóa đơn)',
    required: 'Chưa có đồng ý dữ liệu của hồ sơ này',
  },
});

/** A well-formed id of a case that exists in the dataset (case list facts only, no figures). */
export function checkCase(ctx: Ctx, caseId: string): void {
  if (!CASE_ID.test(caseId)) fail('INVALID_INPUT', T().badId(caseId));
  if (!ctx.exists(caseId)) fail('NOT_FOUND', T().noCase(caseId));
}

export async function consent(ctx: Ctx, caseId: string, scopes: ConsentScopes, who: Who): Promise<Consent> {
  const a = allow('consent', who);
  checkCase(ctx, caseId);
  const st = await ctx.store.getCase(caseId);
  if (st && st.status !== 'none') fail('INVALID_STATE', T().again);
  if (!scopes.cic || !scopes.acct || !scopes.inv) fail('INVALID_INPUT', T().scopes);
  const at = ctx.store.now();
  const clean = { cic: true, acct: true, inv: true };
  await ctx.store.tx(async () => {
    await ctx.store.putCase(caseId, { status: 'consented', consentAt: at, scopes: clean });
    await ctx.store.audit({ actor: a.name, role: a.role, caseId, action: T().audit });
  });
  return { consentAt: at, scopes: clean, shownAt: demoTime(at, (await ctx.params()).evalDate) };
}

/** Every data read starts here: no consent, no data [ASM §6.4-P3]. */
export async function requireConsent(ctx: Ctx, caseId: string): Promise<CaseState> {
  checkCase(ctx, caseId);
  const st = await ctx.store.getCase(caseId);
  if (!st || st.status === 'none' || !st.consentAt) fail('CONSENT_REQUIRED', T().required);
  return st;
}

// `pnpm atom consent --case SME0009`: consent on a scratch store, then the same call again (409).
export const atom: Atom = {
  name: 'consent',
  run: async ({ smeId, data }) => {
    const { scratch } = await import('../scratch.ts');
    const o = await scratch(data);
    const first = await o.consent(smeId, { cic: true, acct: true, inv: true }, 'owner');
    const again = await o.consent(smeId, { cic: true, acct: true, inv: true }, 'owner').then(
      () => 'accepted',
      (e: Error & { code?: string }) => e.code ?? String(e),
    );
    const out = { first, again, status: (await o.caseView(smeId, 'owner')).status, audit: (await o.audit({ caseId: smeId })).events };
    await o.close();
    return out;
  },
};
