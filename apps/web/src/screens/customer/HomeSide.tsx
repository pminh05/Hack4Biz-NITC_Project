import type { CaseStatus, DossierResponse } from '@biz/contracts';
import type { z } from 'zod';
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { HStack } from '@astryxdesign/core/HStack';
import { Step, Stepper } from '@astryxdesign/core/Stepper';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { ui } from '../../copy/index.ts';
import { useDemo } from '../../demo/state.ts';
import { short } from '../../lib/format.ts';
import { usePersona } from '../../lib/persona.ts';
import { fill } from '../../lib/tpl.tsx';
import { Bizziz, stateFor } from '../../parts/Bizziz.ts';
import { useTicks } from '../../lib/stored.ts';
import { useApiData, useCase } from '../../useCase.tsx';
import { Pill, type Tone } from './bits.tsx';
import { actsOf, pn } from './planView.ts';
import { useDocTicks } from './usePlan.ts';
import type { ForecastView } from './useForecast.ts';

const copy = ui.app.home;
type Dossier = z.infer<typeof DossierResponse>;
type StepState = 'success' | 'warning' | 'error' | 'accent' | undefined;
const PLAN_TYPES = ['no_borrow', 'none', 'none_thin'];
/** The advice type's colour, as on Phương án. */
export const TYPE_TONE: Record<Dossier['type'], Tone> = {
  borrow: 'success', partial: 'warning', no_borrow: 'error', not_eligible: 'error', none: 'success', none_thin: 'info',
};

/** The last step once the RM approved: documents still missing, or plan steps done. */
function useLastStep(dossier: Dossier | null, view: ForecastView): string {
  const { missing } = useDocTicks(dossier);
  const [isDone] = useTicks(`biz.acts.${dossier?.caseId}.${dossier?.runId}`);
  if (!dossier) return copy.prepLocked;
  if (PLAN_TYPES.includes(dossier.type)) {
    const acts = actsOf(dossier, view);
    return fill(copy.prepActs, { n: acts.filter((a) => isDone(a.key)).length, total: acts.length });
  }
  return missing ? fill(copy.prepMissing, { n: missing }) : copy.prepAll;
}

/**
 * Five steps from consent to preparing the plan; the RM step waits in saffron [ASM §6.4-P1]. Folded at the
 * bottom of Tổng quan: the file card says what to do, this only says where the advice is.
 */
export function Tracker({ status, dossier, runId, view }: { status: CaseStatus; dossier: Dossier | null; runId: string | null; view: ForecastView }) {
  const [isOpen, setOpen] = useState(false);
  const { item, caseId } = useCase();
  const { h } = usePersona();
  const run = useApiData('run', runId ? { params: { runId }, query: { caseId } } : null);
  const last = useLastStep(dossier, view);
  const approved = status === 'approved';
  const review: StepState = approved ? 'success' : status === 'returned' ? 'error' : status === 'pending' ? 'warning' : undefined;
  const steps: { label: string; sub: string; state: StepState }[] = [
    { label: copy.steps[0], sub: run.data?.steps[0]?.outputSummary || copy.consented, state: 'success' },
    { label: copy.steps[1], sub: item?.hasFlag ? copy.flagged : copy.checked, state: 'success' },
    { label: copy.steps[2], sub: status === 'running' ? copy.running : copy.ran, state: status === 'running' ? 'accent' : 'success' },
    { label: copy.steps[3], sub: fill(copy.review[status as keyof typeof copy.review] ?? '', { h }), state: review },
    {
      label: dossier ? (PLAN_TYPES.includes(dossier.type) ? copy.stepsAfter.plan : copy.stepsAfter.docs) : copy.steps[4],
      sub: last,
      state: approved ? 'accent' : undefined,
    },
  ];
  const active = steps.findIndex((s) => s.state !== 'success');
  const now = steps[active < 0 ? steps.length - 1 : active]!;
  return (
    <Card padding={4}>
      <Collapsible
        isOpen={isOpen}
        onOpenChange={setOpen}
        trigger={
          <VStack gap={0}>
            <Text weight="semibold">{copy.tracker}</Text>
            <Text type="supporting" color="secondary">{isOpen ? copy.trackerOpen : `${now.label}: ${now.sub}`}</Text>
          </VStack>
        }
      >
        <Stepper activeStep={active < 0 ? steps.length : active} orientation="vertical" indicatorPosition="on-track" density="compact" label={copy.tracker}>
          {steps.map((s, i) => (
            <Step key={s.label} step={i} label={s.label} description={s.sub} status={s.state} isDisabled={i > active && !s.state} />
          ))}
        </Stepper>
      </Collapsible>
    </Card>
  );
}

/** One line on the reviewed plan: the top option, or how many ways without a loan. */
function readyLine({ type, top, nonLoan }: Dossier): string {
  if ((type === 'borrow' || type === 'partial') && top) return fill(copy.readyLoan, { name: pn(top), amount: short(top.amount) });
  return type === 'no_borrow' || type === 'not_eligible' ? fill(copy.readyNo, { n: nonLoan.length }) : copy.readyNone;
}

/** After the RM reviewed the advice: what kind of plan is ready, and the way to it. */
export function ReadyCard({ dossier }: { dossier: Dossier }) {
  const { href } = useDemo();
  const { type } = dossier;
  return (
    <Card padding={5} style={{ borderColor: 'var(--vona-saffron)' }}>
      <VStack gap={3}>
        <HStack justify="between" vAlign="center" gap={2}>
          <Text type="overline">{copy.readyTitle}</Text>
          <Pill tone={TYPE_TONE[type]}>{copy.types[type]}</Pill>
        </HStack>
        <Text textWrap="pretty">{readyLine(dossier)}</Text>
        <Button variant="primary" width="100%" label={copy.seePlan} href={href('/app/plan')} />
      </VStack>
    </Card>
  );
}

/** Three questions Bizziz answers from the case's own figures (the screen is P09's). */
export function AskCard() {
  const { href } = useDemo();
  const { h } = usePersona();
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <HStack gap={3} vAlign="center">
          <Bizziz {...stateFor('overview')} size={40} />
          <VStack gap={0}>
            <Text weight="semibold">{copy.askTitle}</Text>
            <Text type="supporting" color="secondary">{fill(copy.askSub, { h })}</Text>
          </VStack>
        </HStack>
        <HStack gap={2} wrap="wrap">
          {copy.askChips.map((q, i) => (
            <Button key={q} variant="pill" label={q} href={`${href('/app/ask')}&q=${i + 1}`} />
          ))}
        </HStack>
      </VStack>
    </Card>
  );
}

/** The approved dossier, only once the RM approved; before that the API answers 423 [ASM §6.4-P1]. */
export function useApprovedDossier(status: CaseStatus | null): Dossier | null {
  const { caseId } = useCase();
  return useApiData('dossier', status === 'approved' ? { params: { id: caseId } } : null).data ?? null;
}
