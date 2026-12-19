import type { SelfTest } from '@biz/contracts';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { useMemo } from 'react';
import type { z } from 'zod';
import { ui } from '../../copy/index.ts';
import { PHONE_QUERY } from '../../demo/state.ts';
import { useApiData, useCase } from '../../useCase.tsx';
import { clock } from '../../lib/format.ts';
import { PassToken } from './Tokens.tsx';
import { plain } from '../../lib/words.ts';
import { share } from './cols.ts';

// Ops › Kiểm thử: the 13 tests run on the engine in use (4 scenarios, edge cases, the five protections),
// plus the practice-set tiles 50/50, 684/684, 1350/1350 [ASM §Crit-MVP], [ASM §6.4]. The API names each test
// by its § code; ops reads it in the design's words (by persona), the detail through `plain`.

const T = ui.console.tests;
type Test = z.infer<typeof SelfTest>;
const label = (t: Test) => T.labels[t.id] ?? plain(t.label);
const detail = (t: Test) => plain(t.detail);

// A column's floor scales up the whole table (floor × share): the result column keeps a small floor so the
// table fits the card at 1440.
const columns = [
  { key: 'label', header: T.cols.name, width: share(4.4), renderCell: (t: Test) => <Text>{label(t)}</Text> },
  { key: 'pass', header: T.cols.result, width: share(1), renderCell: (t: Test) => <PassToken pass={t.pass} /> },
  { key: 'detail', header: T.cols.detail, width: share(4.6), renderCell: (t: Test) => <Text type="supporting" color="secondary">{detail(t)}</Text> },
];

function Tile({ title, value, sub, isOk }: { title: string; value: string; sub: string; isOk: boolean }) {
  return (
    <Card padding={4}>
      <VStack gap={1}>
        <Text type="overline">{title}</Text>
        <Text type="display-3" hasTabularNumbers style={{ color: isOk ? 'var(--color-text-success)' : 'var(--color-text-error)' }}>{value}</Text>
        <Text type="supporting" color="secondary">{sub}</Text>
      </VStack>
    </Card>
  );
}

export function TestsScreen() {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const { reload } = useCase();
  const run = useApiData('selftest', {});
  const tests = run.data?.tests ?? [];
  const passed = tests.filter((t) => t.pass).length;
  const failed = tests.filter((t) => !t.pass);
  const at = useMemo(() => (run.data ? clock(new Date().toISOString(), true) : null), [run.data]); // time of day only: the demo date is the dataset's

  return (
    <VStack gap={5}>
      {run.error && <Banner status="error" title={run.error.message} collapsible={false} />}
      {failed.length > 0 && <Banner status="error" title={T.failed(failed.length)} description={failed.map(label).join('; ')} collapsible={false} />}
      {run.data && (
        <Grid columns={{ minWidth: 220, repeat: 'fit' }} gap={3}>
          <Tile title={T.tile} value={`${passed}/${tests.length}`} sub={T.tileSub} isOk={passed === tests.length} />
          {(run.data.practice ?? []).map((p) => {
            const [title, sub] = T.practice[p.id] ?? [plain(p.label), plain(p.detail)];
            return <Tile key={p.id} title={title} value={`${p.passed}/${p.total}`} sub={sub} isOk={p.pass} />;
          })}
        </Grid>
      )}
      <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
        <HStack gap={2} vAlign="center">
          {run.loading && <Spinner size="sm" />}
          <Text type="supporting" color="secondary">{run.loading ? T.running : at ? T.lastRun(at) : ''}</Text>
        </HStack>
        <Button label={T.rerun} size="sm" isLoading={run.loading} onClick={reload} />
      </HStack>
      {run.data && (isPhone ? (
        <Card padding={0}>
          <List hasDividers>
            {tests.map((t) => (
              <ListItem key={t.id} align="start" label={<Text>{label(t)}</Text>} description={<Text type="supporting" color="secondary">{detail(t)}</Text>} endContent={<PassToken pass={t.pass} />} />
            ))}
          </List>
        </Card>
      ) : (
        <Card padding={0}>
          <Table data={tests} columns={columns} idKey="id" density="compact" verticalAlign="top" />
        </Card>
      ))}
    </VStack>
  );
}
