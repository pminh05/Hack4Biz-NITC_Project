import type { DocItem, NonLoanOption } from '@biz/contracts';
import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { proportional, Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import type { z } from 'zod';
import type { Res } from '../../../api.ts';
import { vi } from '../../../copy/vi.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { dmy, short } from '../../../lib/format.ts';
import { noCodes } from '../../../lib/plain.ts';

// RM › Duyệt › Giấy tờ (or Kế hoạch when the advice is not to borrow): the checklist with who gets each
// document [ASM §AppC-N6], the draft plan for using the funds, and the non-loan options [ASM §5.1].

const T = vi.console.review.docs;
type Dossier = Res<'dossier'>;
type Doc = z.infer<typeof DocItem>;
type Option = z.infer<typeof NonLoanOption>;

const docCols = [
  { key: 'name', header: T.cols.name, width: proportional(2), renderCell: (x: Doc) => <VStack gap={0}><Text>{x.name}</Text><Text type="code" color="secondary">{x.src}</Text></VStack> },
  { key: 'kind', header: T.cols.kind },
  { key: 'who', header: T.cols.who },
  { key: 'have', header: T.cols.state, renderCell: (x: Doc) => <Token label={x.have ? T.have : T.need} color={x.have ? 'green' : 'yellow'} size="sm" /> },
];

function UsePlan({ d, weeks }: { d: Dossier; weeks: Res<'health'>['forecast'] }) {
  const top = d.top!;
  const repay = top.src.repay;
  const lines = [
    T.use.purpose(weeks.firstNeg ? `T${weeks.firstNeg}` : '—', weeks.lastNeg ? `T${weeks.lastNeg}` : '—', repay?.name),
    T.use.amount(short(top.amount), short(weeks.need)),
    T.use.days(top.useDays, dmy(top.disb)),
    T.use.repay(repay ? `${repay.name}, ${dmy(repay.date)}` : T.use.noRepay),
  ];
  return (
    <Card variant="muted">
      <VStack gap={2}>
        <Text weight="semibold">{T.use.title}</Text>
        <List listStyle="disc" density="compact">{lines.map((x) => <ListItem key={x} label={<Text>{noCodes(x)}</Text>} />)}</List>
      </VStack>
    </Card>
  );
}

function Plan({ items }: { items: readonly Option[] }) {
  return (
    <VStack gap={2}>
      <Heading level={3}>{T.plan}</Heading>
      <List hasDividers>
        {items.map((x) => (
          <ListItem
            key={x.k}
            label={<Text weight="medium">{x.k}</Text>}
            description={<VStack gap={0.5}><Text type="supporting">{noCodes(x.detail)}</Text><Text type="code" color="secondary">{x.src}</Text></VStack>}
            endContent={<VStack gap={0.5}><Text hasTabularNumbers>{x.amount == null ? T.noAmount : short(x.amount)}</Text><Text type="supporting" color="secondary">{x.confirm}</Text></VStack>}
          />
        ))}
      </List>
    </VStack>
  );
}

export function DocsSection({ d, h }: { d: Dossier; h: Res<'health'> }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const isLoan = (d.type === 'borrow' || d.type === 'partial') && !!d.top;
  const missing = d.docs.filter((x) => !x.have).length;
  return (
    <VStack gap={5}>
      {isLoan && d.top!.latestSubmit && (
        <Banner status="warning" title={T.latest(dmy(d.top!.latestSubmit))} description={T.missing(missing, d.top!.name, d.top!.id)} collapsible={false} />
      )}
      {d.docs.length > 0 && (
        <VStack gap={2}>
          <HStack justify="between" wrap="wrap" gap={2}>
            <Heading level={3}>{T.title}</Heading>
            <Text type="code" color="secondary">{T.code}</Text>
          </HStack>
          {isPhone ? (
            <List hasDividers>
              {d.docs.map((x) => (
                <ListItem key={x.name} label={<Text>{x.name}</Text>} description={<Text type="supporting" color="secondary">{`${x.kind} · ${x.who}`}</Text>}
                  endContent={<Token label={x.have ? T.have : T.need} color={x.have ? 'green' : 'yellow'} size="sm" />} />
              ))}
            </List>
          ) : (
            <Card padding={0}>
              <Table data={d.docs} columns={docCols} idKey="name" density="compact" verticalAlign="top" />
            </Card>
          )}
        </VStack>
      )}
      {isLoan && <UsePlan d={d} weeks={h.forecast} />}
      {d.nonLoan.length > 0 && <Plan items={d.nonLoan} />}
    </VStack>
  );
}
