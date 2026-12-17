import { useCallback, useEffect, useState } from 'react';

// State kept for the browser tab (sessionStorage), per key: ticked documents, done actions, the chat.
// The key names the case and run, so another case or a new analysis starts clean.

const read = <T,>(key: string, init: T): T => {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : init;
  } catch {
    return init;
  }
};

/** Fired after a write, so every screen part reading the same key shows it (Tổng quan's card and its tracker). */
const CHANGED = 'biz-stored';

export function useStored<T>(key: string, init: T): [T, (next: (v: T) => T) => void] {
  const [state, setState] = useState(() => ({ key, value: read(key, init), isDirty: false }));
  // Another key (case, role or run changed): start from what is stored under it.
  if (state.key !== key) setState({ key, value: read(key, init), isDirty: false });
  // Updaters stay pure (React may call them twice); the write happens after the render.
  useEffect(() => {
    if (!state.isDirty) return;
    sessionStorage.setItem(state.key, JSON.stringify(state.value));
    window.dispatchEvent(new CustomEvent(CHANGED, { detail: state.key }));
  }, [state]);
  useEffect(() => {
    const onChange = (e: Event) => {
      if ((e as CustomEvent<string>).detail === key) setState({ key, value: read(key, init), isDirty: false });
    };
    window.addEventListener(CHANGED, onChange);
    return () => window.removeEventListener(CHANGED, onChange);
    // `init` is a fresh literal each render; the key alone names what to read.
  }, [key]);
  const update = useCallback((next: (v: T) => T) => setState((s) => ({ ...s, value: next(s.value), isDirty: true })), []);
  return [state.key === key ? state.value : read(key, init), update];
}

/** A set of ticked names under one key: [is ticked, toggle]. */
export function useTicks(key: string): [(name: string) => boolean, (name: string) => void] {
  const [ticks, setTicks] = useStored<string[]>(key, []);
  return [(n) => ticks.includes(n), (n) => setTicks((t) => (t.includes(n) ? t.filter((x) => x !== n) : [...t, n]))];
}
