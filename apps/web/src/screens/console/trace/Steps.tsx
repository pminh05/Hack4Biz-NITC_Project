import type { StepStatus, StepTrace } from '@biz/contracts';
import { Card } from '@astryxdesign/core/Card';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { pixel, Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import type { ComponentProps } from 'react';
import { ui } from '../../../copy/index.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { dur } from '../../../lib/format.ts';
import { plain } from '../../../lib/words.ts';

// The 10 steps of one run as a timeline: name, how long it took (bar against the slowest step), the masked
// in/out summary (read through `plain`: products by name, no code) and the status [ASM §6.4-P1], [ASM §6.4-P4].

const T = ui.console.trace;
const COLOR: Record<StepStatus, ComponentProps<typeof Token>['color']> = { pending: 'gray', running: 'blue', done: 'green', failed: 'red' };
const Status = ({ s }: { s: StepStatus }) => <Token label={T.stepStatus[s]} color={COLOR[s]} size="sm" />;

const Name = ({ s }: { s: StepTrace }) => <Text weight="medium">{`${s.step}. ${T.names[s.name]}`}</Text>;
const io = (x: string) => plain(x) || '—';

function columns(max: number) {
  return [
    { key: 'name', header: T.stepCols.step, width: pixel(220), renderCell: (s: StepTrace) => <Name s={s} /> },
    {
      key: 'ms', header: T.stepCols.ms, width: pixel(140), renderCell: (s: StepTrace) => (
        <VStack gap={0.5}>
          <Text hasTabularNumbers>{dur(s.ms)}</Text>
          <ProgressBar label={T.stepCols.ms} isLabelHidden value={s.ms} max={max} />
        </VStack>
      ),
    },
    { key: 'in', header: T.stepCols.in, renderCell: (s: StepTrace) => <Text type="supporting">{io(s.inputSummary)}</Text> },
    { key: 'out', header: T.stepCols.out, renderCell: (s: StepTrace) => <Text type="supporting">{io(s.outputSummary)}</Text> },
    { key: 'status', header: T.stepCols.status, width: pixel(110), renderCell: (s: StepTrace) => <Status s={s.status} /> },
  ];
}

export function Steps({ steps }: { steps: readonly StepTrace[] }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const max = Math.max(1, ...steps.map((s) => s.ms));
  if (isPhone) {
    return (
      <Card padding={0}>
        <List hasDividers>
          {steps.map((s) => (
            <ListItem key={s.step} align="start" label={<Name s={s} />} endContent={<VStack gap={0.5} hAlign="end"><Status s={s.status} /><Text type="supporting" hasTabularNumbers>{dur(s.ms)}</Text></VStack>}
              description={<VStack gap={0.5}>
                <Text type="supporting" color="secondary">{`${T.stepCols.in}: ${io(s.inputSummary)}`}</Text>
                <Text type="supporting" color="secondary">{`${T.stepCols.out}: ${io(s.outputSummary)}`}</Text>
              </VStack>} />
          ))}
        </List>
      </Card>
    );
  }
  return (
    <Card padding={0}>
      <Table data={[...steps]} columns={columns(max)} idKey="step" density="compact" verticalAlign="top" />
    </Card>
  );
}
