import { Role } from '@biz/contracts';
import { navigate, useLocation } from '../router.tsx';

// Demo state lives in the URL, so a video take or a reload opens the same view:
// ?role=owner&case=SME0009&frame=web, and ?demo=0 hides the floating demo button.

export const ROLES = Role.options;
/** The 7 sample cases of the prototype, in its order: 4 required scenarios, then 3 edge cases. */
export const CASE_IDS = ['SME0009', 'SME1091', 'SME0007', 'SME1136', 'SME1123', 'SME0119', 'SME1301'] as const;
export type CaseId = (typeof CASE_IDS)[number];
export type Frame = 'phone' | 'web';
/** Below this width the app is a real phone: no frame, the demo panel opens as a bottom sheet. */
export const PHONE_QUERY = '(max-width: 759px)';
export const isCustomer = (role: Role) => role === 'owner' || role === 'accountant';

export type Demo = { role: Role; caseId: CaseId; frame: Frame; bar: boolean };
export const DEFAULT_DEMO: Demo = { role: 'owner', caseId: 'SME0009', frame: 'web', bar: true };

const isCase = (v: string | null): v is CaseId => (CASE_IDS as readonly (string | null)[]).includes(v);

export function parseDemo(search: string): Demo {
  const q = new URLSearchParams(search);
  const role = Role.safeParse(q.get('role'));
  const caseId = q.get('case');
  return {
    role: role.success ? role.data : DEFAULT_DEMO.role,
    caseId: isCase(caseId) ? caseId : DEFAULT_DEMO.caseId,
    frame: q.get('frame') === 'phone' ? 'phone' : 'web',
    bar: q.get('demo') !== '0',
  };
}

export function demoSearch({ role, caseId, frame, bar }: Demo): string {
  const q = new URLSearchParams({ role, case: caseId, frame });
  if (!bar) q.set('demo', '0');
  return `?${q}`;
}

/** The demo state, a link builder that keeps it, and a setter that can also move to another path. */
export function useDemo() {
  const { path, search } = useLocation();
  const demo = parseDemo(search);
  return {
    ...demo,
    path,
    href: (to: string) => to + demoSearch(demo),
    set: (patch: Partial<Demo>, to = path) => navigate(to + demoSearch({ ...demo, ...patch })),
  };
}
