import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { Switch } from '@astryxdesign/core/Switch';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { CircleCheck, FileText, Info, Landmark, Search, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { vi } from '../../copy/vi.ts';
import { useDemo } from '../../demo/state.ts';
import { bestScreen, useLanding, useStatus } from '../../lib/landing.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill } from '../../lib/tpl.tsx';
import { useNotify } from '../../parts/Toast.tsx';
import { navigate } from '../../router.tsx';
import { useCase } from '../../useCase.tsx';
import { Ink } from './bits.tsx';
import { Handoff } from './States.tsx';
import { Lead, Onboarding } from './Onboarding.tsx';

const copy = vi.app.connect;
const SOURCES = [
  ['acct', Landmark],
  ['inv', FileText],
  ['cic', Search],
] as const;
type Scope = (typeof SOURCES)[number][0];

/** 2026-12-15T02:09:46Z → "09:09 15/12" in the browser's time. */
const clock = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}`;
};

/** Kết nối dữ liệu: one switch per source, read only; nothing is read before consent [ASM §6.4-P3]. */
export function Connect() {
  useLanding('connect');
  const status = useStatus();
  const { act, caseId } = useCase();
  const { href, role } = useDemo();
  const { h } = usePersona();
  const notify = useNotify();
  const [scopes, setScopes] = useState<Record<Scope, boolean>>({ acct: true, inv: true, cic: true });
  const [at, setAt] = useState<string | null>(null);
  const done = !!status && status !== 'none';
  const allOn = SOURCES.every(([k]) => scopes[k]);

  // After consent, go on to the check once the case list shows the new status.
  useEffect(() => {
    if (at && status === 'consented') navigate(href('/app/check'));
  }, [at, status]); // eslint-disable-line react-hooks/exhaustive-deps

  const give = async () => {
    try {
      const res = await act('consent', { params: { id: caseId }, body: { scopes: { cic: scopes.cic, acct: scopes.acct, inv: scopes.inv } } });
      setAt(res.shownAt ?? clock(res.consentAt));
    } catch (e) {
      notify.error(e);
    }
  };

  return (
    <Onboarding step={1} back="welcome">
      <Lead title={copy.title} sub={copy.sub} />
      <HStack gap={1.5} wrap="wrap">
        <Token label={copy.pills[0]} color="green" size="sm" icon={<Icon icon={ShieldCheck} size="sm" />} />
        <Token label={copy.pills[1]} size="sm" />
        <Token label={copy.pills[2]} size="sm" />
      </HStack>
      <Card padding={2}>
        <List hasDividers>
          {SOURCES.map(([k, icon]) => {
            const [title, text] = copy.sources[k];
            return (
              <ListItem
                key={k}
                align="start"
                label={<Text weight="semibold">{title}</Text>}
                description={<Text type="supporting" color="secondary">{fill(text, { h })}</Text>}
                startContent={
                  <Card variant="muted" padding={2}>
                    <Icon icon={icon} size="md" />
                  </Card>
                }
                endContent={
                  <Switch label={title} isLabelHidden value={done || scopes[k]} isDisabled={done} onChange={(on) => setScopes((s) => ({ ...s, [k]: on }))} />
                }
              />
            );
          })}
        </List>
      </Card>
      {!done && !allOn && <Banner status="warning" title={copy.blocked} />}
      <Collapsible
        defaultIsOpen={false}
        chevronPosition="end"
        trigger={
          <HStack gap={2} vAlign="center">
            <Icon icon={Info} size="sm" />
            <Text weight="medium">{copy.use}</Text>
          </HStack>
        }
      >
        <List listStyle="disc" density="compact">
          {copy.useList.map((t) => (
            <ListItem key={t} label={<Text type="supporting">{fill(t, { h })}</Text>} />
          ))}
        </List>
      </Collapsible>
      {done ? (
        <VStack gap={3}>
          <Ink tone="success">
            <HStack gap={2} vAlign="center">
              <Icon icon={CircleCheck} size="sm" />
              <Text color="inherit">{at ? fill(copy.doneAt, { at }) : copy.done}</Text>
            </HStack>
          </Ink>
          <Button variant="primary" size="lg" width="100%" label={copy.next} href={href(`/app/${bestScreen(status ?? 'none')}`)} />
        </VStack>
      ) : role === 'owner' ? (
        <Button variant="primary" size="lg" width="100%" label={copy.give} isDisabled={!allOn} clickAction={give} />
      ) : (
        <Handoff title={copy.give} text={copy.ownerOnly} role="owner" />
      )}
    </Onboarding>
  );
}
