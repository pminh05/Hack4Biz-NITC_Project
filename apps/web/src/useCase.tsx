import type { QueueItem, Role } from '@biz/contracts';
import type { z } from 'zod';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiFailure, call, type Args, type EndpointName, type Res } from './api.ts';
import { useDemo, type CaseId } from './demo/state.ts';

// The selected case (role and case come from the URL) and a version that every action bumps,
// so whatever a screen loaded with useApiData reloads after each action.

export type CallArgs<N extends EndpointName> = Omit<Args<N>, 'role'>;
type Item = z.infer<typeof QueueItem>;

type Load<T> = { data?: T; error?: ApiFailure; loading: boolean };

type CaseState = {
  role: Role;
  caseId: CaseId;
  /** GET /cases for the acting role: the queue, statuses, flags. */
  cases: Item[];
  /** The selected case's row, or null while loading or when the API is down. */
  item: Item | null;
  error?: ApiFailure;
  loading: boolean;
  version: number;
  reload: () => void;
  /** Run an action (consent, run, review, …) then reload everything. */
  act: <N extends EndpointName>(name: N, args: CallArgs<N>) => Promise<Res<N>>;
};

const CaseContext = createContext<CaseState | null>(null);

const asFailure = (e: unknown) => (e instanceof ApiFailure ? e : new ApiFailure('UNKNOWN'));

function useLoad<T>(run: (() => Promise<T>) | null, deps: unknown[]): Load<T> {
  const [state, setState] = useState<Load<T>>({ loading: !!run });
  useEffect(() => {
    if (!run) return setState({ loading: false });
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    run().then(
      (data) => live && setState({ data, loading: false }),
      (e: unknown) => live && setState({ error: asFailure(e), loading: false }),
    );
    return () => {
      live = false;
    };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

export function CaseProvider({ children }: { children: ReactNode }) {
  const { role, caseId } = useDemo();
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const list = useLoad(() => call('cases', { role }), [role, version]);
  const act = useCallback(
    async <N extends EndpointName>(name: N, args: CallArgs<N>) => {
      try {
        return await call(name, { ...args, role } as Args<N>);
      } finally {
        reload();
      }
    },
    [role, reload],
  );
  const value = useMemo<CaseState>(() => {
    const cases = list.data?.cases ?? [];
    const item = cases.find((c) => c.case_id === caseId) ?? null;
    return { role, caseId, cases, item, error: list.error, loading: list.loading, version, reload, act };
  }, [role, caseId, list, version, reload, act]);
  return <CaseContext.Provider value={value}>{children}</CaseContext.Provider>;
}

export function useCase(): CaseState {
  const state = useContext(CaseContext);
  if (!state) throw new Error('useCase outside CaseProvider');
  return state;
}

/** Load one endpoint as the acting role; reloads after every action. Pass null to skip. */
export function useApiData<N extends EndpointName>(name: N, args: CallArgs<N> | null): Load<Res<N>> {
  const { role, version } = useCase();
  const key = args ? JSON.stringify(args) : null;
  return useLoad(key ? () => call(name, { ...JSON.parse(key), role } as Args<N>) : null, [name, key, role, version]);
}
