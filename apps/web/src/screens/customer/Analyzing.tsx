import type { RunView } from '@biz/contracts';
import type { z } from 'zod';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { Check, Circle, Info } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { call } from '../../api.ts';
import { ui } from '../../copy/index.ts';
import { useDemo } from '../../demo/state.ts';
import { useLanding } from '../../lib/landing.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill } from '../../lib/tpl.tsx';
import { Bizziz, stateFor } from '../../parts/Bizziz.ts';
import { useNotify } from '../../parts/Toast.tsx';
import { useCase } from '../../useCase.tsx';
import { Callout } from './bits.tsx';
import { Lead, Onboarding } from './Onboarding.tsx';

const copy = ui.app.analyzing;
/** The ten agent steps shown as five groups: [first step index, end index) of the prototype. */
const GROUPS = [[0, 2], [2, 3], [3, 5], [5, 8], [8, 10]] as const;
const POLL_MS = 500;

/** A finished group: a filled green dot with a tick, as in the prototype. */
function DoneDot() {
  return (
    <HStack
      as="span"
      justify="center"
      vAlign="center"
      aria-hidden
      style={{ width: 'var(--spacing-6)', height: 'var(--spacing-6)', borderRadius: 'var(--radius-full)', background: 'var(--color-success)', color: 'var(--color-on-success)' }}
    >
      <Icon icon={Check} size="sm" color="inherit" />
    </HStack>
  );
}

type Run = z.infer<typeof RunView>;

/** Poll GET /runs/{runId} until the run is done or failed. */
function useRun(runId: string | null): { run: Run | null; failed: boolean } {
  const { role, caseId } = useCase();
  const [run, setRun] = useState<Run | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!runId) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () =>
      call('run', { role, params: { runId }, query: { caseId } }).then(
        (r) => {
          if (!live) return;
          setRun(r);
          if (r.status === 'running') timer = setTimeout(tick, POLL_MS);
        },
        () => live && setFailed(true),
      );
    void tick();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [runId, role, caseId]);
  return { run, failed: failed || run?.status === 'failed' };
}

/** Bizziz đang phân tích: five groups fill in while the ten steps run [ASM §6.2]. */
export function Analyzing() {
  useLanding('analyzing');
  const { item, reload } = useCase();
  const { href } = useDemo();
  const { h } = usePersona();
  const notify = useNotify();
  const { run, failed } = useRun(item?.runId ?? null);
  const told = useRef(false);
  const isDone = run?.status === 'done';
  // Done: say so once, reload the case; its new status (pending) moves the screen to Tổng quan.
  useEffect(() => {
    if (!isDone || told.current) return;
    told.current = true;
    notify.info(copy.finished);
    reload();
  }, [isDone]); // eslint-disable-line react-hooks/exhaustive-deps

  if (failed) {
    return (
      <EmptyState
        title={copy.failed}
        description={copy.failedBody}
        icon={<Bizziz {...stateFor('blocked')} size={72} />}
        headingLevel={1}
        actions={<Button variant="primary" label={copy.toCheck} href={href('/app/check')} />}
      />
    );
  }
  const finished = isDone ? 10 : (run?.steps.filter((s) => s.status === 'done').length ?? 0);
  return (
    <Onboarding step={3}>
      <VStack gap={3} hAlign="center" paddingBlockStart={4}>
        <Bizziz {...stateFor('analyzing')} size={80} />
        <Lead title={copy.title} sub={fill(copy.sub, { h })} isCentered />
      </VStack>
      <ProgressBar label={copy.progress} isLabelHidden value={finished * 10} />
      <Card padding={4}>
        <List hasDividers edge="flush" density="spacious">
          {GROUPS.map(([from, to], i) => {
            const done = finished >= to;
            const now = !done && finished >= from;
            return (
              <ListItem
                key={i}
                label={<Text weight="medium" color={done || now ? 'primary' : 'secondary'}>{fill(copy.groups[i]!, { h })}</Text>}
                startContent={
                  done ? (
                    <DoneDot />
                  ) : now ? (
                    <Spinner size="lg" aria-label={copy.now} />
                  ) : (
                    <Icon icon={Circle} size="md" color="disabled" />
                  )
                }
                endContent={<Text type="supporting" color="secondary">{done ? copy.done : now ? copy.now : ''}</Text>}
              />
            );
          })}
        </List>
      </Card>
      <Callout tone="info" icon={<Icon icon={Info} size="md" />}>
        <Text color="inherit">{fill(copy.note, { h })}</Text>
      </Callout>
    </Onboarding>
  );
}
