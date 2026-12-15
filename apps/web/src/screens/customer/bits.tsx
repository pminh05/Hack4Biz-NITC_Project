import type { TracedNumber } from '@biz/contracts';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { ReactNode } from 'react';
import { Num } from '../../parts/Num.tsx';

// Small shared pieces of the customer screens: tinted text and boxes in Vona status colours,
// and a figure tile. Colours come from theme tokens only.

export type Tone = 'error' | 'info' | 'warning' | 'success';

/** A figure or line in a status colour (negative balance, buffer). */
export function Ink({ tone, children }: { tone?: Tone; children: ReactNode }) {
  if (!tone) return <>{children}</>;
  return (
    <HStack as="span" vAlign="center" style={{ color: `var(--color-text-${tone})` }}>
      {children}
    </HStack>
  );
}

/** A soft status box: alert on Tổng quan, Bizziz's note on Dòng tiền, info notes. */
export function Callout({ tone, icon, children }: { tone: Tone; icon: ReactNode; children: ReactNode }) {
  return (
    <HStack
      gap={3}
      vAlign="start"
      padding={4}
      role="note"
      style={{ background: `var(--color-${tone}-muted)`, color: `var(--color-text-${tone})`, borderRadius: 'var(--radius-container)' }}
    >
      {icon}
      <VStack gap={1}>{children}</VStack>
    </HStack>
  );
}

/** A small rounded tag in a status colour ("Thấp nhất", the welcome hero's warning). */
export function Pill({ tone, isOnSurface, children }: { tone: Tone; isOnSurface?: boolean; children: string }) {
  const background = isOnSurface ? 'var(--color-background-popover)' : `var(--color-${tone}-muted)`;
  return (
    <HStack as="span" paddingInline={2} style={{ background, color: `var(--color-text-${tone})`, borderRadius: 'var(--radius-full)', flexShrink: 0, whiteSpace: 'nowrap' }}>
      <Text type="supporting" weight="semibold" color="inherit">{children}</Text>
    </HStack>
  );
}

/** A labelled figure: label, the traced number, one line under it. */
export function Figure({ label, value, sub, tone, size = 'xl' }: { label: string; value: TracedNumber; sub?: ReactNode; tone?: Tone; size?: 'xl' | '2xl' }) {
  return (
    <VStack gap={0.5}>
      <Text type="supporting" color="secondary">{label}</Text>
      <Ink tone={tone}>
        <Text size={size} weight="semibold" color={tone ? 'inherit' : undefined} hasTabularNumbers>
          <Num value={value} label={label} />
        </Text>
      </Ink>
      {sub && <Text type="supporting" color="secondary">{sub}</Text>}
    </VStack>
  );
}
