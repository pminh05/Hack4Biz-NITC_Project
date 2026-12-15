import type { ImpactRow } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { proportional, Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import type { z } from 'zod';
import { vi } from '../../../copy/vi.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { short } from '../../../lib/format.ts';
import { TypeToken } from '../Tokens.tsx';

// How the 7 sample cases' advice moves from the defaults to the current parameters, each case evaluated on
// its own data [ASM §Crit-Penalty]. An approved run keeps the parameters it was approved with.

const T = vi.console.params.impact;
type Row = z.infer<typeof ImpactRow>;
const tag = (id: string) => (vi.demo.cases as Record<string, { tag: string }>)[id]?.tag ?? '';
const arrow = (a: string, b: string) => `${a} → ${b}`;
const Result = ({ r }: { r: Row }) => <Token label={r.changed ? T.changed : T.same} color={r.changed ? 'yellow' : 'gray'} size="sm" />;

const columns = [
  { key: 'caseId', header: T.cols.case, renderCell: (r: Row) => <Text type="code">{`${r.caseId} ${tag(r.caseId)}`}</Text> },
  { key: 'need', header: T.cols.need, renderCell: (r: Row) => <Text hasTabularNumbers>{arrow(short(r.before.need), short(r.after.need))}</Text> },
  {
    key: 'type', header: T.cols.type, width: proportional(2.6), renderCell: (r: Row) => (
      <HStack gap={1} vAlign="center" wrap="wrap"><TypeToken type={r.before.type} /><Text color="secondary">→</Text><TypeToken type={r.after.type} /></HStack>
    ),
  },
  { key: 'top', header: T.cols.top, renderCell: (r: Row) => <Text type="code">{arrow(r.before.topId ?? '—', r.after.topId ?? '—')}</Text> },
  { key: 'changed', header: T.cols.result, renderCell: (r: Row) => <Result r={r} /> },
];

export function ImpactTable({ rows }: { rows: readonly Row[] }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  if (isPhone) {
    return (
      <List hasDividers>
        {rows.map((r) => (
          <ListItem
            key={r.caseId}
            label={<Text type="code">{`${r.caseId} ${tag(r.caseId)}`}</Text>}
            description={
              <VStack gap={0.5}>
                <Text type="supporting">{arrow(vi.console.type[r.before.type], vi.console.type[r.after.type])}</Text>
                <Text type="supporting" color="secondary">{`${arrow(short(r.before.need), short(r.after.need))} · ${arrow(r.before.topId ?? '—', r.after.topId ?? '—')}`}</Text>
              </VStack>
            }
            endContent={<Result r={r} />}
          />
        ))}
      </List>
    );
  }
  return (
    <Card padding={0}>
      <Table data={[...rows]} columns={columns} idKey="caseId" density="compact" />
    </Card>
  );
}
