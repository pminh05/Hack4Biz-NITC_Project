import { nameOf, type DocItem, type NonLoanOption } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import type { z } from 'zod';
import type { Res } from '../../../api.ts';
import { ui } from '../../../copy/index.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { dm, dmy, short, vnd } from '../../../lib/format.ts';
import { nonLoanTitle, optionName, plain, type WeekSpan } from '../../../lib/words.ts';
import { share } from '../cols.ts';

// RM › Duyệt › Giấy tờ (or Kế hoạch when the advice is not to borrow): the checklist with who gets each
// document [ASM §AppC-N6], the draft plan for using the funds, and the non-loan options [ASM §5.1]. As the
// design: one card with the deadline box, the table and the draft plan; a second card for "Kế hoạch không vay".

const T = ui.console.review.docs;
type Dossier = Res<'dossier'>;
type Forecast = Res<'health'>['forecast'];
type Doc = z.infer<typeof DocItem>;
type Option = z.infer<typeof NonLoanOption>;

/** A document by its name; in English by its code's English name (`src` holds the code: "credit_file_items (dk_kd)"). */
const docName = (x: Doc) => nameOf('doc', /\((\w+)\)/.exec(x.src)?.[1], x.name);

const State = ({ x }: { x: Doc }) => <Token label={x.have ? T.have : T.need} color={x.have ? 'green' : 'yellow'} size="sm" />;

const docCols = [
  { key: 'name', header: T.cols.name, width: share(2.2), renderCell: (x: Doc) => <Text>{docName(x)}</Text> },
  { key: 'kind', header: T.cols.kind, width: share(1), renderCell: (x: Doc) => plain(x.kind) },
  { key: 'who', header: T.cols.who, width: share(1.8), renderCell: (x: Doc) => plain(x.who) },
  { key: 'have', header: T.cols.state, width: share(1), renderCell: (x: Doc) => <State x={x} /> },
];

function UsePlan({ d, cf }: { d: Dossier; cf: Forecast }) {
  const top = d.top!;
  const repay = top.src.repay;
  const start = (k: number | null) => dm(cf.weeks.find((w) => w.k === k)?.start);
  const lines = [
    T.use.purpose(start(cf.firstNeg), start(cf.lastNeg)),
    T.use.amount(vnd(top.amount), vnd(cf.need)),
    T.use.days(top.useDays, dmy(top.disb)),
    T.use.repay(repay ? `${plain(repay.name, cf.weeks)}, ${dmy(repay.date)}` : T.use.noRepay),
  ];
  return (
    <VStack gap={2}>
      <Text type="overline">{T.use.title}</Text>
      <List listStyle="disc" density="compact">{lines.map((x) => <ListItem key={x} label={<Text type="supporting">{x}</Text>} />)}</List>
    </VStack>
  );
}

function Plan({ items, weeks }: { items: readonly Option[]; weeks: readonly WeekSpan[] }) {
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <Heading level={3} accessibilityLevel={2}>{T.plan}</Heading>
        <List hasDividers edge="flush">
          {items.map((x) => (
            <ListItem
              key={x.k}
              align="start"
              label={<Text weight="semibold">{nonLoanTitle(x.k)}</Text>}
              description={<Text type="supporting">{plain(x.detail, weeks)}</Text>}
              endContent={<VStack gap={0.5} hAlign="end"><Text hasTabularNumbers>{x.amount == null ? T.noAmount : short(x.amount)}</Text><Text type="supporting" color="secondary">{x.confirm}</Text></VStack>}
            />
          ))}
        </List>
      </VStack>
    </Card>
  );
}

export function DocsSection({ d, h }: { d: Dossier; h: Res<'health'> }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const isLoan = (d.type === 'borrow' || d.type === 'partial') && !!d.top;
  const missing = d.docs.filter((x) => !x.have).length;
  return (
    <VStack gap={5}>
      {(d.docs.length > 0 || isLoan) && (
        <Card padding={5}>
          <VStack gap={4}>
            <Heading level={3} accessibilityLevel={2}>{isLoan ? T.title(optionName(d.top!)) : T.titlePlain}</Heading>
            {isLoan && d.top!.latestSubmit && (
              <HStack justify="between" vAlign="center" wrap="wrap" gap={2} paddingBlock={3} paddingInline={4}
                style={{ background: 'var(--color-warning-muted)', color: 'var(--color-text-warning)', borderRadius: 'var(--radius-element)' }}>
                <Text weight="medium" color="inherit">{T.latest(dmy(d.top!.latestSubmit))}</Text>
                {missing > 0 && <Text type="supporting" color="inherit">{T.missing(missing)}</Text>}
              </HStack>
            )}
            {d.docs.length > 0 && (isPhone ? (
              <Card padding={0}>
                <List hasDividers>
                  {d.docs.map((x) => (
                    <ListItem key={x.name} align="start" label={<Text>{docName(x)}</Text>} description={<Text type="supporting" color="secondary">{`${plain(x.kind)} · ${plain(x.who)}`}</Text>}
                      endContent={<State x={x} />} />
                  ))}
                </List>
              </Card>
            ) : (
              <Card padding={0}>
                <Table data={d.docs} columns={docCols} idKey="name" density="compact" verticalAlign="top" />
              </Card>
            ))}
            {isLoan && <UsePlan d={d} cf={h.forecast} />}
          </VStack>
        </Card>
      )}
      {d.nonLoan.length > 0 && <Plan items={d.nonLoan} weeks={h.forecast.weeks} />}
    </VStack>
  );
}
