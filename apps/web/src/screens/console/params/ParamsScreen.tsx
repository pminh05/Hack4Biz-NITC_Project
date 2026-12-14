import type { Params, ParamsPatch } from '@biz/contracts';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Fragment, useState } from 'react';
import { vi } from '../../../copy/vi.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { useNotify } from '../../../parts/Toast.tsx';
import { useApiData, useCase } from '../../../useCase.tsx';
import { CustomValue } from './CustomValue.tsx';
import { ImpactTable } from './ImpactTable.tsx';
import { OPTIONS, picked, same, shown, type Key } from './options.ts';

// Ops › Tham số: the ĐỀ XUẤT parameters of the method [ASM §5.3]. Each change is a PUT /params, logged, and
// the 7 sample cases are evaluated again at once. The impact is read with an empty PUT, which changes nothing.

const T = vi.console.params;
const KEYS = Object.keys(OPTIONS) as Key[];

function Control({ k, value, base, isBusy, set }: { k: Key; value: unknown; base: unknown; isBusy: boolean; set: (k: Key, i: number) => void }) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const i = picked(k, value);
  const mark = (j: number) => OPTIONS[k][j]!.label + (base !== undefined && same(OPTIONS[k][j]!.value, base) ? ` · ${T.isDefault}` : '');
  if (isPhone) {
    return (
      <Selector label={T.rows[k][0]} isLabelHidden value={String(i)} isDisabled={isBusy} width="100%"
        options={[...(i < 0 ? [{ value: '-1', label: shown(k, value) }] : []), ...OPTIONS[k].map((_, j) => ({ value: String(j), label: mark(j) }))]}
        onChange={(v) => Number(v) >= 0 && set(k, Number(v))} />
    );
  }
  return (
    <SegmentedControl label={T.rows[k][0]} value={i < 0 ? '' : String(i)} onChange={(v) => set(k, Number(v))} isDisabled={isBusy} size="sm">
      {OPTIONS[k].map((_, j) => <SegmentedControlItem key={j} value={String(j)} label={mark(j)} />)}
    </SegmentedControl>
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
    <VStack gap={6}>
      <Card>
        <VStack gap={4}>
          <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
            <Heading level={3}>{T.title}</Heading>
            <Button label={T.reset} isDisabled={busy || !D || changedKeys === 0} onClick={() => D && put({ ...D }, T.resetDone).catch(notify.error)} />
          </HStack>
          <Text color="secondary">{T.intro}</Text>
          <Banner status="info" title={T.tip} collapsible={false} />
          <VStack gap={3}>
            {KEYS.map((k, n) => (
              <Fragment key={k}>
                {n > 0 && <Divider />}
                <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
                  <VStack gap={0.5}>
                    <Text weight="medium">{T.rows[k][0]}</Text>
                    <Text type="code" color="secondary">{T.rows[k][1]}</Text>
                    {picked(k, P[k]) < 0 && <Text type="supporting" color="accent">{T.customNow(shown(k, P[k]))}</Text>}
                  </VStack>
                  <Control k={k} value={P[k]} base={D?.[k]} isBusy={busy} set={pick} />
                </HStack>
              </Fragment>
            ))}
          </VStack>
          <Divider />
          <CustomValue isBusy={busy} apply={(k, v) => put({ [k]: v } as ParamsPatch, T.saved(T.rows[k][0], String(v)))} />
        </VStack>
      </Card>
      <VStack gap={2}>
        <HStack justify="between" wrap="wrap" gap={2}>
          <Heading level={3}>{T.impact.title}</Heading>
          <Text type="code" color="secondary">{T.impact.summary(impact.filter((r) => r.changed).length, changedKeys)}</Text>
        </HStack>
        {probe.error ? <Banner status="error" title={probe.error.message} collapsible={false} /> : <ImpactTable rows={impact} />}
      </VStack>
    </VStack>
  );
}
