import { useToast } from '@astryxdesign/core/Toast';
import { useMemo } from 'react';
import { messageOf } from '../api.ts';

/** Short confirmations and errors, on Astryx Toast (the app root mounts LayerProvider). */
export function useNotify() {
  const show = useToast();
  return useMemo(
    () => ({
      info: (body: string) => show({ body, type: 'info' }),
      /** Shows the Vietnamese message of an ApiFailure, or a generic one. */
      error: (e: unknown) => show({ body: messageOf(e), type: 'error', isAutoHide: true }),
    }),
    [show],
  );
}
