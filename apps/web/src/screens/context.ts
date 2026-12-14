import { createContext, useContext } from 'react';
import type { ScreenDef } from '../routes.ts';

/** The screen being shown; set by the shells. */
export const ScreenContext = createContext<ScreenDef | null>(null);

export function useScreen(): ScreenDef {
  const screen = useContext(ScreenContext);
  if (!screen) throw new Error('useScreen outside a shell');
  return screen;
}
