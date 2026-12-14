import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

export type Head = { crumb: string; title: string; sub: string; code: string };

/** Console page header: crumb and trace code, the title, one line of context. */
export function PageHeader({ crumb, title, sub, code }: Head) {
  return (
    <VStack gap={1}>
      <HStack justify="between" wrap="wrap" gap={2}>
        <Text type="code" color="secondary">{crumb}</Text>
        <Text type="code" color="secondary">{code}</Text>
      </HStack>
      <Heading level={2} accessibilityLevel={1}>{title}</Heading>
      <Text color="secondary">{sub}</Text>
    </VStack>
  );
}
