import { Avatar } from '@astryxdesign/core/Avatar';
import { Grid, GridSpan } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { Bell } from 'lucide-react';
import { ui } from '../../copy/index.ts';
import { useDemo } from '../../demo/state.ts';
import { dmy, weekday } from '../../lib/format.ts';
import { useLanding } from '../../lib/landing.ts';
import { usePersona, usePhoneApp } from '../../lib/persona.ts';
import { bizOf } from '../../lib/plain.ts';
import { fill } from '../../lib/tpl.tsx';
import { useCase } from '../../useCase.tsx';
import { AlertCard, BalanceCard } from './HomeCards.tsx';
import { FileCard } from './HomeFile.tsx';
import { AskCard, ReadyCard, Tracker, useApprovedDossier } from './HomeSide.tsx';
import { LoadError, Loading, Locked } from './States.tsx';
import { useForecast } from './useForecast.ts';

const copy = ui.app.home;

/** The prototype's round bell with a red dot: decorative, the app sends no notifications yet. */
function Bell40() {
  return (
    <HStack
      as="span"
      role="img"
      aria-label={copy.notify}
      justify="center"
      vAlign="center"
      style={{
        position: 'relative',
        flexShrink: 0,
        width: 'var(--spacing-10)',
        height: 'var(--spacing-10)',
        borderRadius: 'var(--radius-full)',
        background: 'var(--color-background-popover)',
        boxShadow: 'inset 0 0 0 1px var(--color-border)',
      }}
    >
      <Icon icon={Bell} size="md" />
      <HStack
        as="span"
        aria-hidden
        style={{
          position: 'absolute',
          top: 'var(--spacing-2)',
          right: 'var(--spacing-2)',
          width: 'var(--spacing-2)',
          height: 'var(--spacing-2)',
          borderRadius: 'var(--radius-full)',
          background: 'var(--color-error)',
        }}
      />
    </HStack>
  );
}

/** Phone only (the web nav shows it): who the business is, and the bell. */
function BusinessRow() {
  const { item } = useCase();
  const { caseId } = useDemo();
  if (!item) return null;
  const biz = bizOf(item);
  return (
    <HStack gap={3} vAlign="center" paddingBlockStart={1}>
      <Avatar name={ui.demo.cases[caseId].name} size={40} tooltip={false} />
      <StackItem size="fill">
        <VStack gap={0}>
          <Text weight="semibold">{biz.industry}</Text>
          <Text type="supporting" color="secondary">{biz.where}</Text>
        </VStack>
      </StackItem>
      <Bell40 />
    </HStack>
  );
}

/**
 * Tổng quan, in the order the owner acts: when cash may run short [ASM §2-Q1], the file and the next three
 * things to do [ASM §2-Q5], the reviewed plan, the balance and the way into Dòng tiền, Ask Bizziz, and the
 * advice's steps folded at the bottom.
 */
export function Home() {
  useLanding('home');
  const isPhone = usePhoneApp();
  const { who } = usePersona();
  const { status, lock, error, view, runId } = useForecast();
  const dossier = useApprovedDossier(status);
  if (lock) return <Locked />;
  if (error) return <LoadError error={error} />;
  if (!view || !status) return <Loading />;
  const left = (
    <VStack gap={4}>
      <AlertCard view={view} />
      <FileCard view={view} status={status} dossier={dossier} runId={runId} />
    </VStack>
  );
  const right = (
    <VStack gap={4}>
      {dossier && <ReadyCard dossier={dossier} />}
      <BalanceCard view={view} />
      <AskCard />
      <Tracker status={status} dossier={dossier} runId={runId} view={view} />
    </VStack>
  );
  return (
    <VStack gap={5}>
      {isPhone && <BusinessRow />}
      <VStack gap={0.5}>
        <Heading level={1}>{fill(copy.hello, { who })}</Heading>
        <Text color="secondary">{fill(copy.date, { dow: copy.dows[weekday(view.assess)]!, date: dmy(view.assess) })}</Text>
      </VStack>
      {isPhone ? (
        <VStack gap={4}>
          {left}
          {right}
        </VStack>
      ) : (
        <Grid columns={5} gap={5} align="start">
          <GridSpan columns={3}>{left}</GridSpan>
          <GridSpan columns={2}>{right}</GridSpan>
        </Grid>
      )}
    </VStack>
  );
}
