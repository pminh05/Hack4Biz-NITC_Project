import { LayerProvider } from '@astryxdesign/core/Layer';
import { Theme } from '@astryxdesign/core/theme';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { themes } from '../astryx-themes.ts';
import { CaseProvider } from '../useCase.tsx';

/** Render inside the app's providers, at a URL (path and demo query). */
export function renderApp(ui: ReactNode, url = '/') {
  window.history.replaceState(null, '', url);
  return render(
    <Theme theme={themes.vona} mode="light">
      <LayerProvider>
        <CaseProvider>{ui}</CaseProvider>
      </LayerProvider>
    </Theme>,
  );
}
