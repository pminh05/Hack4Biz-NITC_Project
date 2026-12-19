import type { Edit } from '@biz/contracts';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { z } from 'zod';
import { ui } from '../../../copy/index.ts';
import { useDemo } from '../../../demo/state.ts';
import { useApiData, useCase } from '../../../useCase.tsx';
import { clock } from '../../../lib/format.ts';
import { plain } from '../../../lib/words.ts';

// The case's history for the RM: note edits made here (before → after), then the audit lines of this case
// (consent, run, returns with their reason, approval, note edits), newest first [ASM §6.4-P1]. Times on the
// demo clock (shownAt from the API), like the dates in the lines themselves. Actors by role, actions in words.

const T = ui.console.review.decision;
const MAX = 8;

export function History({ edits }: { edits: readonly z.infer<typeof Edit>[] }) {
  const { caseId } = useCase();
  const { href } = useDemo();
  const audit = useApiData('audit', { query: { caseId } });
  const events = audit.data?.events ?? [];
  return (
    <VStack gap={1}>
      <Text type="overline">{T.history}</Text>
      <List density="compact" hasDividers>
        {edits.map((e) => (
          <ListItem
            key={e.at}
            label={<Text type="supporting">{T.edit(e.before || T.empty, e.after || T.empty)}</Text>}
            description={<Text type="supporting" color="secondary">{`${e.shownAt ?? clock(e.at)} · ${e.by}`}</Text>}
          />
        ))}
        {events.slice(0, MAX).map((e) => (
          <ListItem
            key={`${e.at}${e.action}`}
            label={<Text type="supporting">{plain(e.action)}</Text>}
            description={<Text type="supporting" color="secondary">{`${e.shownAt ?? clock(e.at)} · ${ui.console.log.roles[e.role] ?? e.actor}`}</Text>}
          />
        ))}
      </List>
      {events.length > MAX && <Link href={href('/console/log')}>{T.more(events.length)}</Link>}
    </VStack>
  );
}
