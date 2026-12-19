import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { ui } from '../copy/index.ts';
import { useCase } from '../useCase.tsx';

/** Shown while the API (P07) cannot be reached, so screens can stay as they are. */
export function ServerBanner() {
  const { error, reload } = useCase();
  if (error?.code !== 'NETWORK') return null;
  return (
    <Banner
      status="error"
      title={ui.serverDown}
      description={ui.serverDownBody}
      endContent={<Button label={ui.retry} size="sm" onClick={reload} />}
    />
  );
}
