import { plainText, type WeekStart } from '@biz/contracts';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { Res } from '../../../api.ts';
import { ui } from '../../../copy/index.ts';
import { useDemo } from '../../../demo/state.ts';
import { short } from '../../../lib/format.ts';
import { customerSafe } from '../../../lib/plain.ts';
import { optionName } from '../../../lib/words.ts';
import { TypeToken } from '../Tokens.tsx';

// "Khách sẽ thấy": the advice in the customer's words, as the app shows it after approval. Raw strings go
// through plainText of @biz/contracts, the very function the server cleans the owner's dossier with, so the RM
// reads what the customer gets (P12 finding 10); a line still unsafe is left out [ASM §6.4-P2].

const T = ui.console.review.preview;
type Dossier = Res<'dossier'>;

/** The line under the type, as the customer's plan screen words it. */
export function customerLine(d: Dossier): string {
  if ((d.type === 'borrow' || d.type === 'partial') && d.top) return T.loan(optionName(d.top), d.top.provider, short(d.top.amount));
  return T.line[d.type];
}

export function Preview({ d, weeks }: { d: Dossier; weeks: readonly WeekStart[] }) {
  const { set } = useDemo();
  const say = (t: string | undefined) => (t ? plainText(t, weeks) : '');
  const line = say(customerLine(d));
  const body = [say(d.draft?.rationale)].filter((x) => x && customerSafe(x));
  const note = say(d.rmNote);
  return (
    <Card>
      <VStack gap={3}>
        <Text type="overline">{T.title}</Text>
        <HStack>
          <TypeToken type={d.type} customer />
        </HStack>
        {customerSafe(line) && <Heading level={4}>{line}</Heading>}
        {body.map((x) => <Text key={x} type="supporting">{x}</Text>)}
        {note && customerSafe(note) && (
          <VStack gap={0.5}>
            <Text weight="semibold">{T.note}</Text>
            <Text type="supporting">{note}</Text>
          </VStack>
        )}
        <Text type="supporting" color="secondary">{d.status === 'approved' ? T.visible : T.locked}</Text>
        <HStack>
          <Button label={T.open} variant="ghost" size="sm" onClick={() => set({ role: 'owner' }, '/app/plan')} />
        </HStack>
      </VStack>
    </Card>
  );
}
