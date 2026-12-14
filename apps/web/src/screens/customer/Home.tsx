import { Avatar } from '@astryxdesign/core/Avatar';
import { Grid, GridSpan } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { vi } from '../../copy/vi.ts';
import { useDemo } from '../../demo/state.ts';
import { dmy, weekday } from '../../lib/format.ts';
import { useLanding } from '../../lib/landing.ts';
import { usePersona, usePhoneApp } from '../../lib/persona.ts';
import { fill } from '../../lib/tpl.tsx';
import { useCase } from '../../useCase.tsx';
import { AlertCard, BalanceCard } from './HomeCards.tsx';
import { AskCard, ReadyCard, Tracker, useApprovedDossier } from './HomeSide.tsx';
import { LoadError, Loading, Locked } from './States.tsx';
import { useForecast } from './useForecast.ts';

const copy = vi.app.home;

/** Phone only (the web nav shows it): who the business is. */
function BusinessRow() {
  const { item } = useCase();
  const { caseId } = useDemo();
  if (!item) return null;
  return (
    <HStack gap={3} vAlign="center">
      <Avatar name={vi.demo.cases[caseId].name} size="md" tooltip={false} />
      <VStack gap={0}>
        <Text weight="semibold">{item.nganh}</Text>
        <Text type="supporting" color="secondary">{`${item.loai_hinh} · ${item.tinh_thanh}`}</Text>
      </VStack>
    </HStack>
  );
}

/** Tổng quan: the balance, the warning, the five steps, Ask Bizziz [ASM §2-Q1]. */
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
      <BalanceCard view={view} />
      <AlertCard view={view} />
      {dossier && <ReadyCard dossier={dossier} />}
    </VStack>
  );
  const right = (
    <VStack gap={4}>
      <Tracker status={status} dossier={dossier} runId={runId} />
      <AskCard />
    </VStack>
  );
  return (
    <VStack gap={5}>
      {isPhone && <BusinessRow />}
      <VStack gap={1}>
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
