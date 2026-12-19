// Errors and actors shared by the orchestrator blocks. Codes and HTTP statuses come from @biz/contracts,
// so P07 maps an OrchestratorError to `{ error: { code, message, trace_id } }` with ERROR_STATUS[code].
import { byLang, ENDPOINTS, ERROR_STATUS, type ErrorCode, type Role } from '@biz/contracts';

export class OrchestratorError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'OrchestratorError';
    this.code = code;
  }
  get status(): number {
    return ERROR_STATUS[this.code];
  }
}

export const isOrchestratorError = (e: unknown): e is OrchestratorError => e instanceof OrchestratorError;

export function fail(code: ErrorCode, message: string): never {
  throw new OrchestratorError(code, message);
}

/** A ZodError from resolveParams or a contract parse, as INVALID_INPUT (422); anything else is rethrown. */
export function invalidParams(e: unknown): never {
  const issues = (e as { issues?: { path: PropertyKey[]; message: string }[] })?.issues;
  if (!Array.isArray(issues)) throw e;
  fail('INVALID_INPUT', issues.map((i) => `${i.path.join('.') || 'params'}: ${i.message}`).join('; '));
}

/** Who acts. name is free text for the audit (e.g. "RM Tuấn (RM-07)"); it defaults to the role's label. */
export type Actor = { role: Role; name?: string };
export type Who = Role | Actor;

const LABEL = byLang<Record<Role, string>>({
  en: { owner: 'Business owner', accountant: 'Accountant', rm: 'VPBank RM', ops: 'Operations' },
  vi: { owner: 'Chủ SME', accountant: 'Kế toán', rm: 'Chuyên viên VPBank', ops: 'Vận hành' },
});

export const actorOf = (w: Who): Required<Actor> =>
  typeof w === 'string' ? { role: w, name: LABEL()[w] } : { role: w.role, name: w.name?.trim() || LABEL()[w.role] };

/** The agent itself, in the audit log and step traces. */
export const AGENT = { role: 'agent', name: 'Bizziz' } as const;

/** Role check against the "Vai" column of the Contract (ENDPOINTS in @biz/contracts). */
export function allow(endpoint: keyof typeof ENDPOINTS, w: Who): Required<Actor> {
  const a = actorOf(w);
  const roles: readonly Role[] = ENDPOINTS[endpoint].roles;
  if (!roles.includes(a.role)) fail('FORBIDDEN_ROLE', `${a.role} cannot call ${endpoint}`);
  return a;
}
