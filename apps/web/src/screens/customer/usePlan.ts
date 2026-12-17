import { useTicks } from '../../lib/stored.ts';
import { useApiData, useCase } from '../../useCase.tsx';
import { byBank } from './fileView.ts';
import type { Dossier } from './planView.ts';
import { useForecast } from './useForecast.ts';

// The approved advice for Phương án and Giấy tờ: GET /dossier only once the RM approved; before
// that, or if the server still answers 423 AWAITING_RM, the screens show the wait [ASM §6.4-P1].

export function usePlan() {
  const { status, lock, error, view } = useForecast();
  const { caseId } = useCase();
  const load = useApiData('dossier', status === 'approved' ? { params: { id: caseId } } : null);
  const awaiting = load.error?.code === 'AWAITING_RM';
  return {
    status,
    lock,
    view,
    dossier: awaiting ? null : (load.data ?? null),
    isWaiting: !!status && !lock && status !== 'running' && (status !== 'approved' || awaiting),
    error: error ?? (awaiting ? undefined : load.error),
  };
}

/**
 * Documents the customer ticked "Đã có rồi", per case and run; how many are still missing. The bank's own
 * statements and the CIC lookup the owner agreed to are not the customer's to bring. The key is the case and the
 * finished run, so Tổng quan can tick before the review (`runId` from health) and Giấy tờ keeps it after.
 */
export function useDocTicks(d: Pick<Dossier, 'caseId' | 'runId' | 'docs'> | null, caseId = d?.caseId, runId = d?.runId) {
  const [isTicked, toggle] = useTicks(`biz.docs.${caseId}.${runId}`);
  const isOk = (x: Dossier['docs'][number]) => x.have || byBank(x.who) || isTicked(x.name);
  return { isTicked, toggle, isOk, missing: d ? d.docs.filter((x) => !isOk(x)).length : 0 };
}
