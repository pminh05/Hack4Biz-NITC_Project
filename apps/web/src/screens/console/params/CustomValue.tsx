import { PARAM_RANGES } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { useState } from 'react';
import { ApiFailure } from '../../../api.ts';
import { ui } from '../../../copy/index.ts';
import { PHONE_QUERY } from '../../../demo/state.ts';
import { NUMERIC, outOfRange } from './options.ts';

// A value outside the presets. Checked here against PARAM_RANGES before sending; the API checks again and
// answers INVALID_INPUT (422) for anything out of range or inconsistent (partialCover must stay below
// loanCover), which shows on the field [ASM §5.3].

const T = ui.console.params.custom;
type NumKey = (typeof NUMERIC)[number];

export function CustomValue({ apply, isBusy }: { apply: (k: NumKey, v: number) => Promise<void>; isBusy: boolean }) {
  const [key, setKey] = useState<NumKey>('partialCover');
  const [value, setValue] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const r: { min: number; max: number } = PARAM_RANGES[key];
  const isPhone = useMediaQuery(PHONE_QUERY);

  async function submit() {
    if (value == null) return setError(T.empty);
    if (outOfRange(key, value)) return setError(T.out(r.min, r.max));
    try {
      await apply(key, value);
      setValue(null);
    } catch (e) {
      setError(e instanceof ApiFailure && e.code === 'INVALID_INPUT' ? T.refused : e instanceof ApiFailure ? e.message : ui.errors.UNKNOWN);
    }
  }

  return (
    <VStack gap={3}>
      <VStack gap={0.5}>
        <Text weight="medium">{T.title}</Text>
        <Text type="supporting" color="secondary">{T.lead}</Text>
      </VStack>
      <HStack gap={3} wrap="wrap" vAlign="start">
        <Selector
          label={T.param}
          value={key}
          options={NUMERIC.map((k) => ({ value: k, label: ui.console.params.rows[k][0] }))}
          onChange={(v) => {
            setKey(v as NumKey);
            setError(undefined);
          }}
          width={isPhone ? '100%' : 320}
        />
        <NumberInput
          label={T.value}
          value={value}
          onChange={(v) => {
            setValue(v);
            setError(undefined);
          }}
          description={T.range(r.min, r.max)}
          status={error ? { type: 'error', message: error } : undefined}
          step={null}
          width={isPhone ? '100%' : 220}
        />
      </HStack>
      <HStack>
        <Button label={T.apply} onClick={submit} isLoading={isBusy} />
      </HStack>
    </VStack>
  );
}
