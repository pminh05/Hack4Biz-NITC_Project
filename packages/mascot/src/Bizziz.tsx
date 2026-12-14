import { useEffect, useRef } from 'react';
import { mountAvatar, type AvatarOptions, type MountedAvatar } from 'open-bot-avatar/dom';
import { bizziz } from './definition.ts';

/** Body and eyes follow Vona's `primary` and `on-primary` tokens; the app theme defines both variables. */
export const BIZZIZ_COLORS = { color: 'var(--vona-primary)', eyeColor: 'var(--vona-on-primary)' } as const;

export type BizzizProps = Partial<Omit<AvatarOptions, 'definition'>> & { size?: number };

/** open-bot-avatar's React recipe: mount once, update after every render, destroy on unmount. */
export function Bizziz({ size = 64, ...props }: BizzizProps) {
  const host = useRef<HTMLDivElement>(null);
  const avatar = useRef<MountedAvatar | null>(null);
  const options: AvatarOptions = {
    definition: bizziz,
    ...BIZZIZ_COLORS,
    material: 'flat',
    reducedMotion: 'system',
    label: 'Bizziz',
    ...props,
  };
  useEffect(() => {
    avatar.current = mountAvatar(host.current!, options);
    return () => avatar.current?.destroy();
  }, []);
  useEffect(() => avatar.current?.update(options));
  return <div ref={host} style={{ width: size, aspectRatio: '1' }} />;
}
