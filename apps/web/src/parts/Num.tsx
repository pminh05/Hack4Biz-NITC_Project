import { lang, plainText, type TracedNumber } from '@biz/contracts';
import { BottomSheet } from '@astryxdesign/core/BottomSheet';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useState } from 'react';
import { ui } from '../copy/index.ts';
import { plain, sourceWords } from '../lib/words.ts';

/**
 * The sheet is read by the customer too, so both lines go through the customer cleaner of @biz/contracts last
 * (no "giải ngân", no loan-decision wording) [ASM §6.4-P2].
 */
const said = (t: string) => plainText(t, []);
/** How the figure was computed, in words: amounts in full as the canvas writes them, names and symbols spelled out. */
const calcWords = (formula: string) => said(plain(formula.replace(/\bB\(0\)/g, lang() === 'en' ? 'opening balance' : 'số dư đầu kỳ')));

/**
 * A figure with a dotted underline. Pressing it opens "Con số này từ đâu?" as the canvas draws it: what the
 * figure is, the figure, how it was computed and where it was read [ASM §6.4-P5], all in plain words.
 * `size="lg"`: the figure of a tile.
 */
export function Num({ value, label, size }: { value: TracedNumber; label?: string; size?: 'lg' }) {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Button variant={size === 'lg' ? 'figure-lg' : 'figure'} label={ui.num.open(value.display)} onClick={() => setOpen(true)}>
        {value.display}
      </Button>
      <BottomSheet isOpen={isOpen} onOpenChange={setOpen} label={ui.num.sheet} height="hug" padding={5}>
        <VStack gap={3}>
          <Heading level={3}>{ui.num.sheet}</Heading>
          {label && <Text color="secondary">{label}</Text>}
          <Text type="display-3" hasTabularNumbers>
            {value.display}
          </Text>
          <Card variant="muted" padding={3}>
            <VStack gap={1}>
              <Text type="overline">{ui.num.formula}</Text>
              <Text>{calcWords(value.formula)}</Text>
            </VStack>
          </Card>
          <VStack gap={1}>
            <Text type="overline">{ui.num.source}</Text>
            <Text color="secondary">{said(sourceWords(value.source))}</Text>
          </VStack>
        </VStack>
      </BottomSheet>
    </>
  );
}
