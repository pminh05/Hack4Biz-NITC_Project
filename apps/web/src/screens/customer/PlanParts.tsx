import type { TracedNumber } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid, GridSpan } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { ChevronLeft, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { vi } from '../../copy/vi.ts';
import { useDemo } from '../../demo/state.ts';
import { usePhoneApp } from '../../lib/persona.ts';
import { Num } from '../../parts/Num.tsx';
import { Pill, type Tone } from './bits.tsx';

// Layout pieces shared by Phương án, Giấy tờ and the no-loan plan. Colours are theme tokens only.

/** Main column and side column on the web (3:2, like Tổng quan); one column on a phone. */
export function TwoCol({ left, right }: { left: ReactNode; right: ReactNode }) {
  const isPhone = usePhoneApp();
  if (isPhone) {
    return (
      <VStack gap={4}>
        {left}
        {right}
      </VStack>
    );
  }
  return (
    <Grid columns={5} gap={5} align="start">
      <GridSpan columns={3}>{left}</GridSpan>
      <GridSpan columns={2}>{right}</GridSpan>
    </Grid>
  );
}

/** The lead card of the plan: a strip in the advice's colour, an overline and the advice type. */
export function AdviceCard({ strip, tone, over, type, children }: { strip: Tone; tone: Tone; over: string; type: string; children: ReactNode }) {
  return (
    <Card padding={0} elevation="med">
      <VStack gap={0}>
        <HStack aria-hidden style={{ height: 'var(--spacing-1)', background: `var(--color-${strip})` }} />
        <VStack gap={4} padding={5}>
          <HStack justify="between" vAlign="center" gap={2}>
            <Text type="label" color="secondary">{over}</Text>
            <Pill tone={tone}>{type}</Pill>
          </HStack>
          {children}
        </VStack>
      </VStack>
    </Card>
  );
}

/** A titled card in the side column. */
export function SideCard({ title, sub, children }: { title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <VStack gap={0.5}>
          <Text size="lg" weight="semibold">{title}</Text>
          {sub && <Text type="supporting" color="secondary">{sub}</Text>}
        </VStack>
        {children}
      </VStack>
    </Card>
  );
}

/** A plain bulleted list of sentences. */
export function Bullets({ items }: { items: readonly ReactNode[] }) {
  return (
    <List listStyle="disc" density="compact">
      {items.map((x, i) => (
        <ListItem key={i} label={<Text textWrap="pretty">{x}</Text>} />
      ))}
    </List>
  );
}

/** A small label over a value; the value is a traced figure when it has a source. */
export function Stat({ label, n, text }: { label: string; n?: TracedNumber | null; text?: string }) {
  return (
    <VStack gap={0.5}>
      <Text type="supporting" color="secondary">{label}</Text>
      <Text weight="semibold" hasTabularNumbers>{n ? <Num value={n} label={label} /> : (text ?? '—')}</Text>
    </VStack>
  );
}

/** An icon on a round tinted chip (documents, while-waiting rows). */
export function IconChip({ icon, tone }: { icon: LucideIcon; tone?: Tone }) {
  const bg = tone ? `var(--color-${tone}-muted)` : 'var(--color-background-muted)';
  const fg = tone ? `var(--color-text-${tone})` : 'var(--color-text-primary)';
  return (
    <HStack as="span" padding={1.5} vAlign="center" style={{ background: bg, color: fg, borderRadius: 'var(--radius-full)' }} aria-hidden>
      <Icon icon={icon} size="sm" color="inherit" />
    </HStack>
  );
}

/** "‹ Phương án" at the top of Giấy tờ and the no-loan plan. */
export function BackToPlan() {
  const { href } = useDemo();
  return (
    <HStack>
      <Button variant="ghost" size="sm" icon={<Icon icon={ChevronLeft} size="sm" />} label={vi.app.docs.back} href={href('/app/plan')} />
    </HStack>
  );
}
