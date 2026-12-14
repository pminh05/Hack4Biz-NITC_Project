import { LayerProvider } from '@astryxdesign/core/Layer';
import { LinkProvider } from '@astryxdesign/core/Link';
import { Theme } from '@astryxdesign/core/theme';
import { useEffect } from 'react';
import { defaultThemeSlug, themes } from './astryx-themes.ts';
import { useDemo } from './demo/state.ts';
import { HOME_PATH, screenFor } from './routes.ts';
import { RouterLink } from './router.tsx';
import { ConsoleShell } from './shells/ConsoleShell.tsx';
import { CustomerShell } from './shells/CustomerShell.tsx';
import { CaseProvider } from './useCase.tsx';

/** Picks the shell for the screen at this path; an unknown or forbidden path goes to the role's home. */
function Screens() {
  const demo = useDemo();
  const screen = screenFor(demo.path, demo.role);
  useEffect(() => {
    if (!screen) demo.set({}, HOME_PATH[demo.role]);
  });
  if (!screen) return null;
  return screen.shell === 'app' ? <CustomerShell screen={screen} /> : <ConsoleShell screen={screen} />;
}

export function App() {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <LinkProvider component={RouterLink}>
        <LayerProvider>
          <CaseProvider>
            <Screens />
          </CaseProvider>
        </LayerProvider>
      </LinkProvider>
    </Theme>
  );
}
