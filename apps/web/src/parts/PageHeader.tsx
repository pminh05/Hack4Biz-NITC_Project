import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

/** `code` stays in the copy for the team's trace; it is never drawn. */
export type Head = { crumb: string; title: string; sub: string; code?: string };

/** Console page header, as the canvas draws it: overline, serif title, one line of context. */
export function PageHeader({ crumb, title, sub }: Head) {
  return (
    <VStack gap={1.5}>
      <Text type="overline">{crumb}</Text>
      <Heading level={2} accessibilityLevel={1}>{title}</Heading>
      <Text color="secondary">{sub}</Text>
    </VStack>
  );
}
