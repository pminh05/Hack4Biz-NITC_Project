import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import type { ISODateString } from '@astryxdesign/core/Calendar';
import { DateInput } from '@astryxdesign/core/DateInput';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { TextArea } from '@astryxdesign/core/TextArea';
import { VStack } from '@astryxdesign/core/VStack';
import { MessageSquareWarning } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { ui } from '../../copy/index.ts';
import { useDemo } from '../../demo/state.ts';
import { dmy } from '../../lib/format.ts';
import { useLanding, useStatus } from '../../lib/landing.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill } from '../../lib/tpl.tsx';
import { Num } from '../../parts/Num.tsx';
import { useNotify } from '../../parts/Toast.tsx';
import { useApiData, useCase } from '../../useCase.tsx';
import { Callout } from './bits.tsx';
import { assessDate, checkRows } from './checkRows.ts';
import { Lead, Onboarding } from './Onboarding.tsx';
import { Handoff, LoadError, Loading } from './States.tsx';

const copy = ui.app.check;

/** Flag a wrong figure: it goes to the RM with the case, the analysis is not held [ASM §6.4-P1]. */
function Flag({ run }: { run: ReactNode }) {
  const { act, caseId, item } = useCase();
  const notify = useNotify();
  const [isOpen, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [sent, setSent] = useState('');
  const send = async () => {
    try {
      await act('flag', { params: { id: caseId }, body: { text: text.trim() } });
      setSent(text.trim());
      setText('');
      setOpen(false);
      notify.info(copy.flagToast);
    } catch (e) {
      notify.error(e);
    }
  };
  return (
    <>
      {(sent || item?.hasFlag) && (
        <Callout tone="warning" icon={<Icon icon={MessageSquareWarning} size="md" />}>
          <Text color="inherit">{sent ? fill(copy.flagSent, { text: sent }) : copy.flagKept}</Text>
        </Callout>
      )}
      {isOpen && (
        <Card padding={4}>
          <VStack gap={2}>
            <TextArea label={copy.flagLabel} value={text} onChange={setText} rows={2} />
            <Button width="100%" label={copy.flagSend} isDisabled={!text.trim()} clickAction={send} />
          </VStack>
        </Card>
      )}
      <VStack gap={2}>
        {run}
        <Button size="lg" width="100%" label={copy.flagOpen} onClick={() => setOpen((o) => !o)} />
      </VStack>
    </>
  );
}

/** The accountant's check: each figure with its source, an optional submit date, then run. */
function AccountantCheck() {
  const { act, caseId } = useCase();
  const status = useStatus();
  const { h, H } = usePersona();
  const notify = useNotify();
  const snap = useApiData('snapshot', { params: { id: caseId } });
  const [submitDate, setSubmitDate] = useState<ISODateString | undefined>();
  if (snap.error) return <LoadError error={snap.error} />;
  if (!snap.data) return <Loading />;
  const assess = assessDate(snap.data.items);
  const run = async () => {
    try {
      await act('startRun', { params: { id: caseId }, body: submitDate ? { submitDate } : {} });
    } catch (e) {
      notify.error(e);
    }
  };
  return (
    <>
      <Card padding={4}>
        <List hasDividers edge="flush" density="spacious">
          {checkRows(snap.data.items, h, H).map((r) => (
            <ListItem
              key={r.key}
              label={<Text weight="medium">{r.label}</Text>}
              description={r.sub ? <Text type="supporting" color="secondary">{r.sub}</Text> : undefined}
              endContent={
                <Text weight="semibold" hasTabularNumbers>
                  <Num value={r.value} label={r.label} />
                </Text>
              }
            />
          ))}
        </List>
      </Card>
      <Card padding={4}>
        <DateInput
          label={fill(copy.submitLabel, { h })}
          description={submitDate ? fill(copy.submitSet, { date: dmy(submitDate) }) : fill(copy.submitEmpty, { date: dmy(assess) })}
          value={submitDate}
          onChange={setSubmitDate}
          min={(assess ?? undefined) as ISODateString | undefined}
          format="system_date"
          placeholder={copy.submitPlaceholder}
          hasClear
        />
      </Card>
      <Flag
        run={
          status === 'consented' || status === 'returned' ? (
            <Button variant="primary" size="lg" width="100%" label={status === 'returned' ? copy.rerun : copy.run} clickAction={run} />
          ) : (
            <Text type="supporting" color="secondary">{copy.runLocked}</Text>
          )
        }
      />
    </>
  );
}

/** Kiểm số liệu [ASM §6.2-Analyze]. The owner waits here while the accountant checks. */
export function Check() {
  useLanding('check');
  const status = useStatus();
  const { role, href } = useDemo();
  const { reload } = useCase();
  const { h } = usePersona();
  const waiting = role === 'owner' && status === 'consented';
  // The owner's screen follows the accountant: when the run starts, the gate moves it on.
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(reload, 3000);
    return () => clearInterval(t);
  }, [waiting, reload]);
  return (
    <Onboarding step={2} back="connect">
      <Lead
        title={role === 'owner' ? fill(copy.title, { h }) : copy.titleAccountant}
        sub={role === 'owner' ? fill(copy.sub, { h }) : copy.subAccountant}
      />
      {!status || status === 'none' ? null : role === 'accountant' ? (
        <AccountantCheck />
      ) : waiting ? (
        <Handoff title={copy.waitTitle} text={fill(copy.waitText, { h })} role="accountant" />
      ) : (
        <Button variant="primary" size="lg" width="100%" label={ui.app.connect.next} href={href('/app/home')} />
      )}
    </Onboarding>
  );
}
