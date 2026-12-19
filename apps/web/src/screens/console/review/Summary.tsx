import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { Res } from '../../../api.ts';
import { ui } from '../../../copy/index.ts';
import { fill } from '../../../lib/tpl.tsx';
import { plain } from '../../../lib/words.ts';
import { byBank } from '../../customer/fileView.ts';
import { LevelToken, reasonNode } from '../Attention.tsx';

// The head of Duyệt lời tư vấn: why this case needs the RM, how far the customer's file is, the note Bizziz
// drafted for the RM, and a way to each section [ASM §AppC-N1] [ASM §6.4-P1]. The level is named rules, not a
// credit rating [ASM §AppC-N12]; every reason keeps its figure and source [ASM §6.4-P5].

const T = ui.console.review.summary;
export type SectionKey = keyof typeof T.nav;
/** The element id of each section the summary links to. */
export const sectionId = (k: SectionKey) => `review-${k}`;

/** `onJump` lets the phone switch to the section's tab before the page scrolls to it. */
export function Summary({ h, d, sections, onJump }: { h: Res<'health'>; d: Res<'dossier'>; sections: readonly SectionKey[]; onJump?: (k: SectionKey) => void }) {
  const weeks = h.forecast.weeks;
  const a = h.attention;
  const have = d.docs.filter((x) => x.have || byBank(x.who)).length;
  const note = d.rmNote ? { k: T.yourNote, text: d.rmNote } : d.draft?.rmNote ? { k: T.note, text: plain(d.draft.rmNote, weeks) } : null;
  const jump = (k: SectionKey) => {
    onJump?.(k);
    // After the tab (if any) has rendered the section.
    requestAnimationFrame(() => document.getElementById(sectionId(k))?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <Text type="overline">{T.title}</Text>
        <Grid columns={{ minWidth: 240, repeat: 'fit' }} gap={5} align="start">
          {a && (
            <VStack gap={2}>
              <HStack gap={2} vAlign="center">
                <Text weight="semibold">{T.level}</Text>
                <LevelToken level={a.level} />
              </HStack>
              <List listStyle="disc" density="compact">
                {a.reasons.map((r) => <ListItem key={r.k} label={<Text textWrap="pretty">{reasonNode(r)}</Text>} />)}
              </List>
            </VStack>
          )}
          <VStack gap={2}>
            <Text weight="semibold">{T.file}</Text>
            <Text>{fill(T.fileCount, { have, total: d.docs.length })}</Text>
            {note && (
              <VStack gap={0.5}>
                <Text weight="semibold">{note.k}</Text>
                <Text color="secondary" textWrap="pretty">{note.text}</Text>
              </VStack>
            )}
          </VStack>
        </Grid>
        <Divider />
        <HStack gap={1} vAlign="center" wrap="wrap" role="navigation" aria-label={T.jump}>
          <Text type="supporting" color="secondary">{T.jump}</Text>
          {sections.map((k) => <Button key={k} variant="ghost" size="sm" label={T.nav[k]} onClick={() => jump(k)} />)}
        </HStack>
      </VStack>
    </Card>
  );
}
