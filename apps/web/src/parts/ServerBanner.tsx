import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { vi } from '../copy/vi.ts';
import { useCase } from '../useCase.tsx';

/** Shown while the API (P07) cannot be reached, so screens can stay as they are. */
export function ServerBanner() {
  const { error, reload } = useCase();
  if (error?.code !== 'NETWORK') return null;
  return (
    <Banner
      status="error"
      title={vi.serverDown}
      description={vi.serverDownBody}
      endContent={<Button label={vi.retry} size="sm" onClick={reload} />}
    />
  );
}
