import { nameOf, type ProductEval } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import type { ReactNode } from 'react';
import type { z } from 'zod';
import type { Res } from '../../../api.ts';
import { ui } from '../../../copy/index.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { short } from '../../../lib/format.ts';
import { gateTitle, optionName, plain, type WeekSpan } from '../../../lib/words.ts';
import { share } from '../cols.ts';

// RM › Duyệt › Khuyến nghị, second half: the closest VPBank option [ASM §6.3], the gate that blocks a loan
// [ASM §2-Q4], what would make the case eligible, and each excluded product with its reason [ASM §AppA].
// One card each, as the design; products by name.

const T = ui.console.review.reco;
type Dossier = Res<'dossier'>;
type Product = z.infer<typeof ProductEval>;

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <HStack justify="between" vAlign="end" wrap="wrap" gap={2}>
          <Heading level={3} accessibilityLevel={2}>{title}</Heading>
          {note && <Text type="supporting" color="secondary">{note}</Text>}
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}

function Vpb({ vpb, weeks }: { vpb: NonNullable<Dossier['vpb']>; weeks: readonly WeekSpan[] }) {
  const { e, lead } = vpb;
  const ok = vpb.status === 'eligible';
  const lines = ok
    ? [`${T.vpbEligible} ${T.vpbCompare(short(e.amount), short(lead.amount), e.cost == null ? '—' : short(e.cost), lead.cost == null ? '—' : short(lead.cost), e.speed, lead.speed)}`, ...vpb.better]
    : [T.vpbBlocked, ...vpb.blockers.map((b) => b.text)];
  return (
    <Section title={T.vpb} note={e.id === lead.id ? optionName(e) : T.vpbVs(optionName(e), optionName(lead))}>
      <VStack gap={1.5}>
        {lines.map((x) => <Text key={x}>{plain(x, weeks)}</Text>)}
      </VStack>
    </Section>
  );
}

export function OptionsSection({ d, weeks }: { d: Dossier; weeks: readonly WeekSpan[] }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const reasons = (e: Product) => plain([...new Set(e.fails.map((f) => f.text))].join('; '), weeks);
  const excluded = [
    { key: 'id', header: T.ex.product, width: share(1.4), renderCell: (e: Product) => <Text>{optionName(e)}</Text> },
    { key: 'provider', header: T.ex.provider, width: share(1), renderCell: (e: Product) => nameOf('provider', e.provider) },
    { key: 'why', header: T.ex.reason, width: share(2), renderCell: (e: Product) => <Text type="supporting">{reasons(e)}</Text> },
  ];
  return (
    <VStack gap={5}>
      {d.vpb && <Vpb vpb={d.vpb} weeks={weeks} />}
      {d.gate.length > 0 && (
        <Section title={T.gate}>
          <List hasDividers edge="flush">
            {d.gate.map((g) => <ListItem key={g.k} label={<Text weight="semibold">{gateTitle(g.k)}</Text>} description={<Text>{plain(g.ev, weeks)}</Text>} />)}
          </List>
        </Section>
      )}
      {d.conditional.length > 0 && (
        <Section title={T.conditional}>
          <List listStyle="disc" density="compact">
            {d.conditional.map((x) => <ListItem key={x} label={<Text>{plain(x, weeks)}</Text>} />)}
          </List>
        </Section>
      )}
      {d.excluded.length > 0 && (
        <Section title={T.excluded} note={T.excludedCount(d.ranking.length, d.excluded.length)}>
          {isPhone ? (
            <Card padding={0}>
              <List hasDividers>
                {d.excluded.map((e) => (
                  <ListItem key={e.id} align="start" label={<Text weight="medium">{optionName(e)}</Text>}
                    description={<VStack gap={0.5}><Text type="supporting" color="secondary">{nameOf('provider', e.provider)}</Text><Text type="supporting">{reasons(e)}</Text></VStack>} />
                ))}
              </List>
            </Card>
          ) : (
            <Card padding={0}>
              <Table data={d.excluded} columns={excluded} idKey="id" density="compact" verticalAlign="top" />
            </Card>
          )}
        </Section>
      )}
    </VStack>
  );
}
