import type { TracedNumber } from '@biz/contracts';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { LucideIcon } from 'lucide-react';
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

/**
 * The prototype's square icon tile (40 px, rounded): `surface` is white with a border (welcome perks),
 * `muted` the grey ground (data sources), a tone its soft colour.
 */
export function Ico({ icon, tone = 'muted' }: { icon: LucideIcon; tone?: Tone | 'muted' | 'surface' }) {
  const isTone = tone !== 'muted' && tone !== 'surface';
  const background = tone === 'surface' ? 'var(--color-background-popover)' : isTone ? `var(--color-${tone}-muted)` : 'var(--color-background-muted)';
  return (
    <HStack
      as="span"
      justify="center"
      vAlign="center"
      aria-hidden
      style={{
        flexShrink: 0,
        width: 'var(--spacing-10)',
        height: 'var(--spacing-10)',
        borderRadius: 'var(--radius-element)',
        background,
        color: isTone ? `var(--color-text-${tone})` : 'var(--color-text-primary)',
        boxShadow: tone === 'surface' ? 'inset 0 0 0 1px var(--color-border)' : undefined,
      }}
    >
      <Icon icon={icon} size="md" color="inherit" />
    </HStack>
  );
}

/**
 * A soft status box: alert on Tổng quan, Bizziz's note on Dòng tiền, info notes. `isCompact` is the tighter box
 * inside a card (the submit deadline, the reasons not to borrow).
 */
export function Callout({ tone, icon, isCompact, children }: { tone: Tone; icon: ReactNode; isCompact?: boolean; children: ReactNode }) {
  return (
    <HStack
      gap={3}
      vAlign="start"
      padding={isCompact ? 3 : 4}
      role="note"
      style={{ background: `var(--color-${tone}-muted)`, color: `var(--color-text-${tone})`, borderRadius: 'var(--radius-container)' }}
    >
      {icon}
      <VStack gap={1}>{children}</VStack>
    </HStack>
  );
}

/**
 * A small round tag: a status colour ("Thấp nhất", the advice type, "Đã làm"), or `neutral`, outlined on a white
 * ground ("Rút lại bất cứ lúc nào"), or `accent` (Bizziz's "AI"). `isOnSurface` puts a status colour on a white
 * ground (the welcome hero).
 */
export function Pill({ tone, isOnSurface, icon, children }: { tone: Tone | 'neutral' | 'accent'; isOnSurface?: boolean; icon?: ReactNode; children: string }) {
  const isNeutral = tone === 'neutral';
  const background = isOnSurface || isNeutral ? 'var(--color-background-popover)' : tone === 'accent' ? 'var(--vona-iris-subtle)' : `var(--color-${tone}-muted)`;
  const color = isNeutral ? 'var(--color-text-secondary)' : `var(--color-text-${tone})`;
  return (
    <HStack
      as="span"
      gap={1.5}
      vAlign="center"
      paddingInline={2}
      paddingBlock={0.5}
      style={{
        background,
        color,
        borderRadius: 'var(--radius-full)',
        boxShadow: isNeutral ? 'inset 0 0 0 1px var(--color-border)' : undefined,
        flexShrink: 0,
        whiteSpace: 'nowrap',
      }}
    >
      {icon}
      <Text type="supporting" weight="medium" color="inherit">{children}</Text>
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
