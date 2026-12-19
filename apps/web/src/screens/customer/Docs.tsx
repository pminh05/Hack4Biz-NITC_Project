import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { Check, Clock, FileText, Send } from 'lucide-react';
import { ui } from '../../copy/index.ts';
import { useDemo } from '../../demo/state.ts';
import { useLanding } from '../../lib/landing.ts';
import { usePersona } from '../../lib/persona.ts';
import { plainWho } from '../../lib/plain.ts';
import { fill, tpl } from '../../lib/tpl.tsx';
import { optionName } from '../../lib/words.ts';
import { Bizziz, stateFor } from '../../parts/Bizziz.ts';
import { Num } from '../../parts/Num.tsx';
import { useNotify } from '../../parts/Toast.tsx';
import { Callout } from './bits.tsx';
import { CashPlan } from './CashPlan.tsx';
import { BackToPlan, Bullets, IconChip, TwoCol } from './PlanParts.tsx';
import { byBank, docName } from './fileView.ts';
import { kindOf, offerOf, providerOf, type Dossier } from './planView.ts';
import { LoadError, Loading, Locked } from './States.tsx';
import { useDocTicks, usePlan } from './usePlan.ts';
import type { ForecastView } from './useForecast.ts';
import { Wait } from './Wait.tsx';

const copy = ui.app.docs;

/** The checklist: what the bank needs, who gets each paper, "Đã có rồi" for the ones at hand [ASM §2-Q5]. */
function Checklist({ d }: { d: Dossier }) {
  const { h, H } = usePersona();
  const { isTicked, toggle, isOk, missing } = useDocTicks(d);
  const have = d.docs.length - missing;
  const label = fill(copy.have, { n: have, total: d.docs.length });
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <Text size="lg" weight="semibold">{label}</Text>
        <ProgressBar label={label} isLabelHidden value={have} max={d.docs.length || 1} variant="success" />
        <List hasDividers edge="flush" density="spacious">
          {d.docs.map((x) => (
            <ListItem
              key={x.name}
              align="start"
              startContent={<IconChip icon={isOk(x) ? Check : FileText} tone={isOk(x) ? 'success' : 'warning'} />}
              label={<Text weight="medium" textWrap="pretty">{docName(x)}</Text>}
              description={<Text type="supporting" color="secondary">{plainWho(x.who, h, H)}</Text>}
              endContent={!x.have && !byBank(x.who) && <Button size="sm" label={isTicked(x.name) ? copy.unmark : copy.mark} onClick={() => toggle(x.name)} />}
            />
          ))}
        </List>
      </VStack>
    </Card>
  );
}

/** Giấy tờ cần chuẩn bị: the deadline, the checklist, the draft plan for using the money, share with the accountant. */
function DocsList({ d, v }: { d: Dossier; v: ForecastView }) {
  const { role } = useDemo();
  const { H } = usePersona();
  const notify = useNotify();
  const offer = offerOf(d, v);
  const closest = d.ranking.find((e) => !e.feasible);
  const sub = offer ? `${offer.name} · ${offer.provider}` : closest ? fill(copy.closest, { name: `${optionName(closest)} · ${providerOf(closest)}` }) : '';
  const right = (
    <VStack gap={4}>
      {offer && (
        <Card padding={5}>
          <VStack gap={2}>
            <HStack gap={2} vAlign="center">
              <Bizziz {...stateFor('overview')} size={32} />
              <Text size="lg" weight="semibold">{copy.usePlan}</Text>
            </HStack>
            <Bullets items={offer.use} />
            <Text type="supporting" color="secondary">{fill(copy.useEdit, { H })}</Text>
          </VStack>
        </Card>
      )}
      <Button size="lg" width="100%" icon={<Icon icon={Send} size="sm" />} label={copy.share[role] ?? copy.share.owner!} onClick={() => notify.info(copy.shared)} />
    </VStack>
  );
  return (
    <VStack gap={4}>
      <BackToPlan />
      <VStack gap={0.5}>
        <Heading level={1}>{copy.title}</Heading>
        {sub && <Text color="secondary">{sub}</Text>}
      </VStack>
      {offer?.late && (
        <Callout tone="warning" icon={<Icon icon={Clock} size="lg" />}>
          <Text weight="semibold" color="inherit">{tpl(copy.lateLead, { late: <Num value={offer.late} label={copy.lateLabel} /> })}</Text>
          <Text>{fill(copy.lateText, { critical: offer.critical })}</Text>
        </Callout>
      )}
      <TwoCol left={<Checklist d={d} />} right={right} />
    </VStack>
  );
}

/** Giấy tờ: documents for a loan plan, or the step-by-step plan without a loan [ASM §2-Q5] [ASM §6.2-Evaluate]. */
export function Docs() {
  useLanding('docs');
  const { status, lock, view, dossier, isWaiting, error } = usePlan();
  if (lock) return <Locked />;
  if (error) return <LoadError error={error} />;
  if (isWaiting && status) return <Wait status={status} />;
  if (!view || !dossier) return <Loading />;
  return kindOf(dossier.type) === 'loan' ? <DocsList d={dossier} v={view} /> : <CashPlan d={dossier} v={view} />;
}
