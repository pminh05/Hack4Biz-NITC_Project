import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { Layers, ShieldCheck, TrendingUp } from 'lucide-react';
import { vi } from '../../copy/vi.ts';
import { useDemo } from '../../demo/state.ts';
import { useLanding } from '../../lib/landing.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill } from '../../lib/tpl.tsx';
import { Bizziz, stateFor } from '../../parts/Bizziz.ts';
import { Logo } from '../../parts/Logo.tsx';
import { Pill } from './bits.tsx';
import { Lead, Onboarding } from './Onboarding.tsx';

const copy = vi.app.welcome;
const PERK_ICONS = [TrendingUp, Layers, ShieldCheck];

/** The prototype's hero: a 26-week balance that dips, the dip bridged in saffron. Decorative. */
function Hero() {
  return (
    <VStack gap={1} padding={4} aria-hidden style={{ background: 'var(--vona-iris-subtle)', borderRadius: 'var(--radius-page)' }}>
      <HStack justify="between" vAlign="start" gap={3}>
        <VStack gap={2} hAlign="start">
          <Text type="supporting" color="secondary">{copy.heroLabel}</Text>
          <Pill tone="error" isOnSurface>{copy.heroPill}</Pill>
        </VStack>
        <Bizziz {...stateFor('overview')} size={56} />
      </HStack>
      <svg viewBox="0 0 320 96" preserveAspectRatio="none" width="100%" height="72">
        <line x1="0" y1="58" x2="320" y2="58" stroke="var(--color-border-control)" strokeDasharray="3 4" />
        <path d="M0 30 C40 26 60 40 80 52 S120 92 150 84 S200 50 230 34 S290 22 320 18 L320 58 L0 58 Z" fill="var(--color-background-popover)" opacity=".55" />
        <path d="M0 30 C40 26 60 40 80 52 S120 92 150 84 S200 50 230 34 S290 22 320 18" fill="none" stroke="var(--vona-primary)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        <circle cx="150" cy="84" r="5" fill="var(--color-background-popover)" stroke="var(--color-text-error)" strokeWidth="2.5" />
        <path d="M100 58 C120 30 170 30 190 58" fill="none" stroke="var(--vona-saffron)" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </VStack>
  );
}

/** Chào mừng: three promises and one way in [ASM §6.1]. */
export function Welcome() {
  useLanding('welcome');
  const { href } = useDemo();
  const { h } = usePersona();
  return (
    <Onboarding>
      <HStack justify="between" vAlign="center">
        <Logo />
        <Text type="supporting" color="secondary">{copy.tagline}</Text>
      </HStack>
      <Hero />
      <Lead title={copy.title} sub={copy.sub} />
      <VStack gap={3}>
        {copy.perks.map(([title, text], i) => (
          <HStack key={title} gap={3} vAlign="start">
            <Card padding={2} variant="default">
              <Icon icon={PERK_ICONS[i]!} size="md" />
            </Card>
            <VStack gap={0.5}>
              <Text weight="semibold">{title}</Text>
              <Text type="supporting" color="secondary">{fill(text, { h })}</Text>
            </VStack>
          </HStack>
        ))}
      </VStack>
      <VStack gap={2} hAlign="center">
        <Button variant="primary" size="lg" width="100%" label={copy.start} href={href('/app/connect')} />
        <Text type="supporting" color="secondary" justify="center">{fill(copy.note, { h })}</Text>
      </VStack>
    </Onboarding>
  );
}
