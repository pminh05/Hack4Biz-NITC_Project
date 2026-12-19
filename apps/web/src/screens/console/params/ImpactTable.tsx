import type { ImpactRow } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import type { z } from 'zod';
import { ui } from '../../../copy/index.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { short } from '../../../lib/format.ts';
import { byPersona, persona, productName } from '../../../lib/words.ts';
import { share } from '../cols.ts';

// How the 7 sample cases' advice moves from the defaults to the current parameters, each case evaluated on
// its own data [ASM §Crit-Penalty]. An approved run keeps the parameters it was approved with. Cases go by
// persona and the lead option by its name, as in the design.

const T = ui.console.params.impact;
type Row = z.infer<typeof ImpactRow>;
const arrow = (a: string, b: string) => (a === '—' && b === '—' ? '—' : `${a} → ${b}`);
const top = (id: string | null) => (id ? productName(id) : '—');
const Result = ({ r }: { r: Row }) => <Token label={r.changed ? T.changed : T.same} color={r.changed ? 'yellow' : 'gray'} size="sm" />;
const type = (r: Row) => arrow(ui.console.type[r.before.type], ui.console.type[r.after.type]);

const columns = [
  { key: 'caseId', header: T.cols.case, width: share(1), renderCell: (r: Row) => <Text weight="medium">{persona(r.caseId)}</Text> },
  { key: 'need', header: T.cols.need, width: share(1.3), renderCell: (r: Row) => <Text hasTabularNumbers>{arrow(short(r.before.need), short(r.after.need))}</Text> },
  { key: 'type', header: T.cols.type, width: share(1.9), renderCell: type },
  { key: 'top', header: T.cols.top, width: share(2), renderCell: (r: Row) => arrow(top(r.before.topId), top(r.after.topId)) },
  { key: 'changed', header: T.cols.result, width: share(1), renderCell: (r: Row) => <Result r={r} /> },
];

export function ImpactTable({ rows: raw }: { rows: readonly Row[] }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const rows = [...raw].sort(byPersona((r) => r.caseId));
  if (isPhone) {
    const line = (k: keyof typeof T.short, v: string) => (
      <Text type="supporting"><Text type="supporting" color="secondary">{T.short[k]}</Text>{` ${v}`}</Text>
    );
    return (
      <Card padding={0}>
        <List hasDividers>
          {rows.map((r) => (
            <ListItem
              key={r.caseId}
              align="start"
              label={<HStack justify="between" gap={2} vAlign="start"><Text weight="medium">{persona(r.caseId)}</Text><Result r={r} /></HStack>}
              description={
                <VStack gap={0.5}>
                  {line('need', arrow(short(r.before.need), short(r.after.need)))}
                  {line('type', type(r))}
                  {line('top', arrow(top(r.before.topId), top(r.after.topId)))}
                </VStack>
              }
            />
          ))}
        </List>
      </Card>
    );
  }
  return (
    <Card padding={0}>
      <Table data={rows} columns={columns} idKey="caseId" density="compact" verticalAlign="top" />
    </Card>
  );
}
