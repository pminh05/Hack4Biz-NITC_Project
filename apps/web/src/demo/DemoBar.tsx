import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Section } from '@astryxdesign/core/Section';
import { Selector } from '@astryxdesign/core/Selector';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { Theme } from '@astryxdesign/core/theme';
import { Token } from '@astryxdesign/core/Token';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { RotateCcw } from 'lucide-react';
import { themes } from '../astryx-themes.ts';
import { call } from '../api.ts';
import { vi } from '../copy/vi.ts';
import { Logo } from '../parts/Logo.tsx';
import { useNotify } from '../parts/Toast.tsx';
import { HOME_PATH, screenFor } from '../routes.ts';
import { useCase } from '../useCase.tsx';
import { CASE_IDS, PHONE_QUERY, ROLES, isCustomer, useDemo, type CaseId, type Frame } from './state.ts';
import type { Role } from '@biz/contracts';

/** "S1 · anh Minh · Sắp thiếu tiền, có nhiều cách vay"; the short form drops the situation. */
export const caseOption = (id: CaseId, short = false) => {
  const c = vi.demo.cases[id];
  return { value: id, label: [c.tag, `${c.title} ${c.name}`, short ? '' : c.label].filter(Boolean).join(' · ') };
};

const roleOption = (r: Role) => ({ value: r, label: vi.demo.roles[r] });

/** Presenter bar, dark like the prototype: role, sample case, phone or web frame, reset. */
export function DemoBar() {
  const demo = useDemo();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const hasFrame = !isPhone && isCustomer(demo.role);
  const setRole = (v: string) => {
    const role = ROLES.find((r) => r === v) ?? demo.role;
    demo.set({ role }, screenFor(demo.path, role) ? demo.path : HOME_PATH[role]);
  };
  const { reload } = useCase();
  const notify = useNotify();
  const reset = async () => {
    try {
      await call('demoReset', { role: demo.role, body: {} });
      notify.info(vi.demo.resetDone);
    } catch (e) {
      notify.error(e);
    }
    reload();
  };
  return (
    <Theme theme={themes.vona} mode="dark">
      <Section variant="muted" padding={2}>
        <HStack gap={3} wrap="wrap" vAlign="center">
          <HStack gap={2} vAlign="center">
            <Logo size="sm" />
            <Token label={vi.demo.badge} color="yellow" size="sm" />
          </HStack>
          {isPhone ? (
            <Selector label={vi.demo.roleLabel} isLabelHidden size="sm" value={demo.role} options={ROLES.map(roleOption)} onChange={setRole} />
          ) : (
            <SegmentedControl label={vi.demo.roleLabel} size="sm" value={demo.role} onChange={setRole}>
              {ROLES.map((r) => <SegmentedControlItem key={r} value={r} label={vi.demo.roles[r]} />)}
            </SegmentedControl>
          )}
          <HStack gap={2} vAlign="center">
            {!isPhone && <Text type="supporting" color="secondary">{vi.demo.caseLabel}</Text>}
            <Selector
              label={vi.demo.caseLabel}
              isLabelHidden
              size="sm"
              value={demo.caseId}
              options={CASE_IDS.map((id) => caseOption(id, isPhone))}
              onChange={(v) => demo.set({ caseId: CASE_IDS.find((id) => id === v) ?? demo.caseId })}
            />
          </HStack>
          {hasFrame && (
            <SegmentedControl label={vi.demo.frameLabel} size="sm" value={demo.frame} onChange={(v) => demo.set({ frame: v as Frame })}>
              <SegmentedControlItem value="phone" label={vi.demo.frames.phone} />
              <SegmentedControlItem value="web" label={vi.demo.frames.web} />
            </SegmentedControl>
          )}
          <StackItem size="fill" />
          <Button label={vi.demo.reset} variant="ghost" size="sm" icon={<Icon icon={RotateCcw} />} clickAction={reset} />
        </HStack>
      </Section>
    </Theme>
  );
}
