import type { CaseStatus } from '@biz/contracts';
import { useEffect } from 'react';
import { ui, type AppScreen } from '../copy/index.ts';
import { useDemo } from '../demo/state.ts';
import { useNotify } from '../parts/Toast.tsx';
import { navigate } from '../router.tsx';
import { HOME_PATH } from '../routes.ts';
import { useCase } from '../useCase.tsx';
import { fill } from './tpl.tsx';
import { usePersona } from './persona.ts';

// Which customer screen fits a case status: bestScreen and the gates of the prototype
// (main_logic.js), plus the tab lock before consent [ASM §6.4-P3].

const MAIN: readonly AppScreen[] = ['home', 'cash', 'plan', 'docs', 'ask'];

/** Where a case lands when it is opened or picked: none → welcome, running → analyzing … */
export function bestScreen(status: CaseStatus): AppScreen {
  if (status === 'none') return 'welcome';
  if (status === 'consented') return 'check';
  if (status === 'running') return 'analyzing';
  return status === 'approved' ? 'plan' : 'home';
}

/** A screen the status does not allow sends the person on; null means stay. */
export function gate(screen: AppScreen, status: CaseStatus): AppScreen | null {
  if (screen === 'check') return status === 'none' ? 'connect' : status === 'running' ? 'analyzing' : null;
  if (screen === 'analyzing') return status === 'running' ? null : bestScreen(status);
  if (MAIN.includes(screen) && status === 'running') return 'analyzing';
  // [ASM §6.4-P1] documents follow the advice: until the RM approved it, Phương án shows the wait.
  return screen === 'docs' && status !== 'approved' && !lockOf(status) ? 'plan' : null;
}

/** The tabs stay locked until consent, then until the first analysis: where to go to open them. */
export type Lock = 'connect' | 'check';
export const lockOf = (status: CaseStatus | null | undefined): Lock | null =>
  status === 'none' ? 'connect' : status === 'consented' ? 'check' : null;

/** The selected case's status, or null while the case list loads. */
export function useStatus(): CaseStatus | null {
  const { item, caseId } = useCase();
  return item?.case_id === caseId ? item.status : null;
}

let landedOn: string | null = null;
/** For tests: forget which case the app landed on. */
export const resetLanding = () => {
  landedOn = null;
};

/**
 * Every customer screen calls this. Opening the app on the role's home, or picking another
 * case, goes to bestScreen; otherwise only the gates apply. Redirects replace history.
 */
export function useLanding(screen: AppScreen): void {
  const status = useStatus();
  const { role, caseId, href } = useDemo();
  useEffect(() => {
    if (!status) return;
    const switched = landedOn !== null && landedOn !== caseId;
    const opened = landedOn === null && HOME_PATH[role] === `/app/${screen}`;
    landedOn = caseId;
    const to = switched || opened ? bestScreen(status) : gate(screen, status);
    if (to && to !== screen) navigate(href(`/app/${to}`), { replace: true });
  }, [status, caseId, screen]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** For the tab bar: null when the tabs are open, else a reminder that sends back to the open step. */
export function useTabLock(): { lock: Lock; remind: () => void } | null {
  const lock = lockOf(useStatus());
  const { href } = useDemo();
  const { h } = usePersona();
  const notify = useNotify();
  if (!lock) return null;
  return {
    lock,
    remind: () => {
      notify.info(fill(ui.app.locked[lock].toast, { h }));
      navigate(href(`/app/${lock}`));
    },
  };
}
