import type { SelfTest } from '@biz/contracts';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Spinner } from '@astryxdesign/core/Spinner';
import { proportional, Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { useMemo } from 'react';
import type { z } from 'zod';
import { vi } from '../../copy/vi.ts';
import { PHONE_QUERY } from '../../demo/state.ts';
import { useApiData, useCase } from '../../useCase.tsx';
import { clock } from '../../lib/format.ts';
import { PassToken } from './Tokens.tsx';

// Ops › Kiểm thử: the 13 tests run on the engine in use (4 scenarios, edge cases, the five protections),
// plus the practice-set tiles 50/50, 684/684, 1350/1350 [ASM §Crit-MVP], [ASM §6.4]. § codes are shown
// here on purpose: this is a technical screen.

const T = vi.console.tests;
type Test = z.infer<typeof SelfTest>;

// A column's floor scales up the whole table (floor × 7 / its share): the narrow result column keeps a small
// floor so the table fits the card at 1440 instead of overflowing past "Chi tiết".
const columns = [
  { key: 'id', header: T.cols.code, width: proportional(1.1), renderCell: (t: Test) => <Text type="code">{t.id}</Text> },
  { key: 'label', header: T.cols.name, width: proportional(2.6) },
  { key: 'pass', header: T.cols.result, width: proportional(0.7, { minWidth: 80 }), renderCell: (t: Test) => <PassToken pass={t.pass} /> },
  { key: 'detail', header: T.cols.detail, width: proportional(2.6), renderCell: (t: Test) => <Text type="supporting" color="secondary">{t.detail}</Text> },
];

function Tile({ title, value, sub, isOk }: { title: string; value: string; sub: string; isOk: boolean }) {
  return (
    <Card padding={4}>
      <VStack gap={1}>
        <Text type="code" color="secondary">{title}</Text>
        <Text type="display-3" hasTabularNumbers color={isOk ? 'primary' : 'accent'}>{value}</Text>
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
      <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
        <HStack gap={2} vAlign="center">
          {run.loading && <Spinner size="sm" />}
          <Text color="secondary">{run.loading ? T.running : at ? T.lastRun(at) : ''}</Text>
        </HStack>
        <Button label={T.rerun} isLoading={run.loading} onClick={reload} />
      </HStack>
      {run.error && <Banner status="error" title={run.error.message} collapsible={false} />}
      {failed.length > 0 && <Banner status="error" title={T.failed(failed.length)} description={failed.map((t) => t.id).join(', ')} collapsible={false} />}
      {run.data && (
        <Grid columns={{ minWidth: 200 }} gap={3}>
          <Tile title={T.tile} value={`${passed}/${tests.length}`} sub={T.tileSub} isOk={passed === tests.length} />
          {(run.data.practice ?? []).map((p) => (
            <Tile key={p.id} title={p.label} value={`${p.passed}/${p.total}`} sub={p.detail.split(' · ').slice(1).join(' · ') || p.detail} isOk={p.pass} />
          ))}
        </Grid>
      )}
      {run.data && (isPhone ? (
        <List hasDividers>
          {tests.map((t) => (
            <ListItem key={t.id} label={<Text>{t.label}</Text>} description={<VStack gap={0.5}><Text type="code" color="secondary">{t.id}</Text><Text type="supporting" color="secondary">{t.detail}</Text></VStack>} endContent={<PassToken pass={t.pass} />} />
          ))}
        </List>
      ) : (
        <Card padding={0}>
          <Table data={tests} columns={columns} idKey="id" density="compact" verticalAlign="top" />
        </Card>
      ))}
    </VStack>
  );
}
