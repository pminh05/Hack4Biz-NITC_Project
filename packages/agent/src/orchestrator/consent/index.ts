// Block `consent`, step 1: the owner agrees to the CIC lookup and the use of account and invoice data.
// Without it no data of the case is read [ASM §6.4-P3]. A second consent is INVALID_STATE (409).
import type { Atom } from '@biz/contracts';
import { demoTime } from '../clock.ts';
import type { Ctx } from '../context.ts';
import { allow, fail, type Who } from '../errors.ts';
import type { CaseState } from '../store/index.ts';
import type { Consent, ConsentScopes } from '../types.ts';

const CASE_ID = /^SME\d{4}$/;

/** A well-formed id of a case that exists in the dataset (case list facts only, no figures). */
export function checkCase(ctx: Ctx, caseId: string): void {
  if (!CASE_ID.test(caseId)) fail('INVALID_INPUT', `Mã hồ sơ không hợp lệ: ${caseId}`);
  if (!ctx.exists(caseId)) fail('NOT_FOUND', `Không có hồ sơ ${caseId}`);
}

export function consent(ctx: Ctx, caseId: string, scopes: ConsentScopes, who: Who): Consent {
  const a = allow('consent', who);
  checkCase(ctx, caseId);
  const st = ctx.store.getCase(caseId);
  if (st && st.status !== 'none') fail('INVALID_STATE', 'Hồ sơ đã có đồng ý dữ liệu');
  if (!scopes.cic || !scopes.acct || !scopes.inv) fail('INVALID_INPUT', 'Cần đồng ý đủ ba phạm vi: tra CIC, tài khoản, hóa đơn');
  const at = ctx.store.now();
  const clean = { cic: true, acct: true, inv: true };
  ctx.store.tx(() => {
    ctx.store.putCase(caseId, { status: 'consented', consentAt: at, scopes: clean });
    ctx.store.audit({ actor: a.name, role: a.role, caseId, action: 'Đồng ý tra CIC và dùng dữ liệu (CIC, tài khoản, hóa đơn)' });
  });
  return { consentAt: at, scopes: clean, shownAt: demoTime(at, ctx.params().evalDate) };
}

/** Every data read starts here: no consent, no data [ASM §6.4-P3]. */
export function requireConsent(ctx: Ctx, caseId: string): CaseState {
  checkCase(ctx, caseId);
  const st = ctx.store.getCase(caseId);
  if (!st || st.status === 'none' || !st.consentAt) fail('CONSENT_REQUIRED', 'Chưa có đồng ý dữ liệu của hồ sơ này');
  return st;
}

// `pnpm atom consent --case SME0009`: consent on a scratch store, then the same call again (409).
export const atom: Atom = {
  name: 'consent',
  run: async ({ smeId, data }) => {
    const { scratch } = await import('../scratch.ts');
    const o = scratch(data);
    const first = o.consent(smeId, { cic: true, acct: true, inv: true }, 'owner');
    const again = (() => {
      try {
        o.consent(smeId, { cic: true, acct: true, inv: true }, 'owner');
        return 'accepted';
      } catch (e) {
        return (e as Error & { code?: string }).code ?? String(e);
      }
    })();
    const out = { first, again, status: o.caseView(smeId, 'owner').status, audit: o.audit({ caseId: smeId }).events };
    o.close();
    return out;
  },
};
