import type { TracedNumber } from '@biz/contracts';
import { BottomSheet } from '@astryxdesign/core/BottomSheet';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useState } from 'react';
import { vi } from '../copy/vi.ts';

/**
 * A figure with a dotted underline. Pressing it opens "Con số này từ đâu?": the table,
 * column and rows it was read from, and how it was computed [ASM §6.4-P5].
 */
export function Num({ value, label }: { value: TracedNumber; label?: string }) {
  const [isOpen, setOpen] = useState(false);
  const { table, column, rows } = value.source;
  return (
    <>
      <Button variant="figure" label={vi.num.open(value.display)} onClick={() => setOpen(true)}>
        {value.display}
      </Button>
      <BottomSheet isOpen={isOpen} onOpenChange={setOpen} label={vi.num.sheet} height="hug" padding={6}>
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={3}>{vi.num.sheet}</Heading>
            {label && <Text color="secondary">{label}</Text>}
          </VStack>
          <Text type="display-3" hasTabularNumbers>
            {value.display}
          </Text>
          <Card variant="muted" padding={3}>
            <VStack gap={1}>
              <Text weight="semibold">{vi.num.formula}</Text>
              <Text>{value.formula}</Text>
            </VStack>
          </Card>
          <MetadataList title={vi.num.source}>
            <MetadataListItem label={vi.num.table}>
              <Text type="code">{table}</Text>
            </MetadataListItem>
            <MetadataListItem label={vi.num.column}>
              <Text type="code">{column}</Text>
            </MetadataListItem>
            <MetadataListItem label={vi.num.rows}>
              <Text type="code">{rows}</Text>
            </MetadataListItem>
          </MetadataList>
        </VStack>
      </BottomSheet>
    </>
  );
}
