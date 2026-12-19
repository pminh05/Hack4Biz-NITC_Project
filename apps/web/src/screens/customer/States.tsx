import type { Role } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { HStack } from '@astryxdesign/core/HStack';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { messageOf } from '../../api.ts';
import { ui } from '../../copy/index.ts';
import { useDemo } from '../../demo/state.ts';
import { lockOf, useStatus } from '../../lib/landing.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill } from '../../lib/tpl.tsx';
import { Bizziz, stateFor } from '../../parts/Bizziz.ts';
import { useCase } from '../../useCase.tsx';

/** A tab screen before consent or before the first analysis [ASM §6.4-P3]. */
export function Locked() {
  const lock = lockOf(useStatus()) ?? 'connect';
  const { href } = useDemo();
  const { h } = usePersona();
  const copy = ui.app.locked[lock];
  return (
    <EmptyState
      title={copy.title}
      description={fill(copy.body, { h })}
      icon={<Bizziz {...stateFor('blocked')} size={72} />}
      headingLevel={1}
      actions={<Button variant="primary" label={copy.action} href={href(`/app/${lock}`)} />}
    />
  );
}

/** A load that failed: what went wrong, and try again. */
export function LoadError({ error }: { error: unknown }) {
  const { reload } = useCase();
  return (
    <EmptyState
      title={ui.app.loadError}
      description={messageOf(error)}
      icon={<Bizziz {...stateFor('blocked')} size={72} />}
      headingLevel={1}
      actions={<Button label={ui.retry} onClick={reload} />}
    />
  );
}

/** Placeholder blocks while a screen loads. */
export function Loading() {
  return (
    <VStack gap={4} aria-busy>
      <Skeleton height={40} width="60%" />
      <Skeleton height={160} />
      <Skeleton height={96} index={1} />
    </VStack>
  );
}

/** One customer role waits on the other (owner consents, accountant checks): say so, offer the switch. */
export function Handoff({ title, text, role }: { title: string; text: string; role: Role }) {
  const { set } = useDemo();
  return (
    <Card padding={5}>
      <HStack gap={4} vAlign="start">
        <Bizziz {...stateFor('awaitingReview')} size={48} />
        <VStack gap={3}>
          <VStack gap={1}>
            <Text weight="semibold">{title}</Text>
            <Text color="secondary">{text}</Text>
          </VStack>
          <HStack>
            <Button size="sm" label={fill(ui.demo.asRole, { role: ui.demo.roles[role] })} onClick={() => set({ role })} />
          </HStack>
        </VStack>
      </HStack>
    </Card>
  );
}
