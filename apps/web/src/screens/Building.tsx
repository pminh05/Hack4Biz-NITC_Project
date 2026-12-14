import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Bizziz, stateFor } from '../parts/Bizziz.ts';
import { vi } from '../copy/vi.ts';
import { useScreen } from './context.ts';

/** Placeholder for a screen a later plan builds (P08–P10). */
export function Building() {
  const { title } = useScreen();
  return (
    <EmptyState
      title={vi.app.building}
      description={`${title}. ${vi.app.buildingBody}`}
      icon={<Bizziz {...stateFor('analyzing')} size={72} />}
      headingLevel={2}
    />
  );
}
