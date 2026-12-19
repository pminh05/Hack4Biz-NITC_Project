import type { Params, ParamsPatch } from '@biz/contracts';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Spinner } from '@astryxdesign/core/Spinner';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Fragment, useState, type ReactNode } from 'react';
import { ui } from '../../../copy/index.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { useNotify } from '../../../parts/Toast.tsx';
import { useApiData, useCase } from '../../../useCase.tsx';
import { CustomValue } from './CustomValue.tsx';
import { ImpactTable } from './ImpactTable.tsx';
import { OPTIONS, picked, same, shown, type Key } from './options.ts';

// Ops › Tham số: the team's own parameters of the method [ASM §5.3], as the design's card "Tham số nhóm tự đặt":
// each row a label and one plain line on the left, its options as pills in one column on the right (stacked on
// a phone). Each change is a PUT /params, logged, and the 7 sample cases are evaluated again at once. The impact
// is read with an empty PUT, which changes nothing.

const T = ui.console.params;
const KEYS = Object.keys(OPTIONS) as Key[];

/** The options of one parameter as pills, the current one filled; "· mặc định" marks the server's default. */
function Pills({ k, value, base, isBusy, set }: { k: Key; value: unknown; base: unknown; isBusy: boolean; set: (k: Key, i: number) => void }) {
  const i = picked(k, value);
  return (
    <HStack gap={1.5} wrap="wrap" role="group" aria-label={T.rows[k][0]}>
      {OPTIONS[k].map((o, j) => {
        const label = o.label + (base !== undefined && same(o.value, base) ? ` · ${T.isDefault}` : '');
        return <ToggleButton key={label} label={label} size="sm" isPressed={i === j} isDisabled={isBusy} onPressedChange={() => i !== j && set(k, j)} />;
      })}
    </HStack>
  );
}

/** One parameter: label and its plain line, then the pills; side by side on the web, stacked on a phone. */
function Row({ k, children, note }: { k: Key; children: ReactNode; note?: string }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const about = (
    <VStack gap={0.5}>
      <Text weight="medium">{T.rows[k][0]}</Text>
      <Text type="supporting" color="secondary">{T.rows[k][1]}</Text>
      {note && <Text type="supporting" color="accent">{note}</Text>}
    </VStack>
  );
  if (isPhone) return <VStack gap={2} paddingBlock={3}>{about}{children}</VStack>;
  return (
    <HStack gap={5} vAlign="center" paddingBlock={3}>
      <StackItem style={{ flex: 1, minWidth: 0 }}>{about}</StackItem>
      <StackItem style={{ flex: 2, minWidth: 0 }}>{children}</StackItem>
    </HStack>
  );
}

export function ParamsScreen() {
  const { act } = useCase();
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  const current = useApiData('getParams', {});
  const probe = useApiData('putParams', { body: {} });
  const P = current.data?.params;
  const D = current.data?.defaults; // the server's defaults [ASM §5.3]

  async function put(body: ParamsPatch, done: string) {
    setBusy(true);
    try {
      await act('putParams', { body });
      notify.info(done);
    } finally {
      setBusy(false);
    }
  }
  const pick = (k: Key, i: number) =>
    put({ [k]: OPTIONS[k][i]!.value } as ParamsPatch, T.saved(T.rows[k][0], OPTIONS[k][i]!.label)).catch(notify.error);

  if (current.error) return <Banner status="error" title={current.error.message} collapsible={false} />;
  if (!P) return <Spinner />;
  const changedKeys = D ? (Object.keys(D) as (keyof Params)[]).filter((k) => !same(P[k], D[k])).length : 0;
  const impact = probe.data?.impact ?? [];

  return (
    <VStack gap={5}>
      <Card padding={5}>
        <VStack gap={2}>
          <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
            <Heading level={3} accessibilityLevel={2}>{T.title}</Heading>
            <Button label={T.reset} isDisabled={busy || !D || changedKeys === 0} onClick={() => D && put({ ...D }, T.resetDone).catch(notify.error)} />
          </HStack>
          <Text color="secondary">{T.intro}</Text>
          <HStack paddingBlock={3} paddingInline={4} style={{ background: 'var(--vona-iris-subtle)', borderRadius: 'var(--radius-element)' }}>
            <Text>{T.tip}</Text>
          </HStack>
          <VStack gap={0}>
            {KEYS.map((k) => (
              <Fragment key={k}>
                <Divider />
                <Row k={k} note={picked(k, P[k]) < 0 ? T.customNow(shown(k, P[k])) : undefined}>
                  <Pills k={k} value={P[k]} base={D?.[k]} isBusy={busy} set={pick} />
                </Row>
              </Fragment>
            ))}
            <Divider />
          </VStack>
          <VStack paddingBlockStart={2}>
            <CustomValue isBusy={busy} apply={(k, v) => put({ [k]: v } as ParamsPatch, T.saved(T.rows[k][0], String(v)))} />
          </VStack>
        </VStack>
      </Card>
      <Card padding={5}>
        <VStack gap={3}>
          <HStack justify="between" vAlign="end" wrap="wrap" gap={2}>
            <Heading level={3} accessibilityLevel={2}>{T.impact.title}</Heading>
            <Text type="supporting" color="secondary">{T.impact.summary(impact.filter((r) => r.changed).length, changedKeys)}</Text>
          </HStack>
          {probe.error ? <Banner status="error" title={probe.error.message} collapsible={false} /> : <ImpactTable rows={impact} />}
        </VStack>
      </Card>
    </VStack>
  );
}
