import type { CaseStatus, Edit } from '@biz/contracts';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { TextArea } from '@astryxdesign/core/TextArea';
import { VStack } from '@astryxdesign/core/VStack';
import { useState } from 'react';
import type { z } from 'zod';
import { ApiFailure } from '../../../api.ts';
import { ui } from '../../../copy/index.ts';
import { useNotify } from '../../../parts/Toast.tsx';
import { useCase } from '../../../useCase.tsx';
import { StatusToken } from '../Tokens.tsx';
import { personaIn } from '../../../lib/words.ts';
import { History } from './History.tsx';

// Step 10, the RM's decision [ASM §6.4-P1]: approve the advice (never a loan [ASM §6.4-P2]) or return it to
// Bizziz with a reason (required: the client refuses one under 5 characters, the server answers REASON_REQUIRED).
// The note to the customer is the only thing the RM writes; every edit is logged. No number can be edited.
// Both decisions name the run on screen: if Bizziz has run again since, the server refuses (INVALID_STATE).

const T = ui.console.review.decision;
type Props = { runId: string; status: CaseStatus; rmNote: string; suggestion?: string; hasFlag: boolean };
type Busy = 'approve' | 'return' | 'note' | null;
/** The shortest reason the design asks for ("ít nhất 5 ký tự"). */
const MIN_REASON = 5;

/** A refusal the RM can fix in the field (banned phrase, missing reason), or null for a toast. */
const fieldError = (e: unknown) =>
  e instanceof ApiFailure && e.code === 'REASON_REQUIRED' ? T.reasonRequired : e instanceof ApiFailure && e.code === 'INVALID_INPUT' ? T.banned : null;

export function DecisionCard({ runId, status, rmNote, suggestion, hasFlag }: Props) {
  const { act, caseId } = useCase();
  const notify = useNotify();
  const [busy, setBusy] = useState<Busy>(null);
  const [isReturning, setReturning] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const [note, setNote] = useState(rmNote);
  const [noteError, setNoteError] = useState<string>();
  const [edits, setEdits] = useState<z.infer<typeof Edit>[]>([]);
  const canAct = status === 'pending';
  const noteLocked = status === 'approved';

  async function run(kind: Busy, job: () => Promise<void>, onField: (m: string) => void) {
    setBusy(kind);
    try {
      await job();
    } catch (e) {
      const m = fieldError(e);
      if (m) onField(m);
      else notify.error(e);
    } finally {
      setBusy(null);
    }
  }

  const approve = () => run('approve', async () => {
    await act('review', { params: { id: caseId }, body: { action: 'approve', runId } });
    notify.info(T.approvedToast(personaIn(caseId)));
  }, (m) => notify.info(m));

  function sendBack() {
    const text = reason.trim();
    if (text.length < MIN_REASON) return setReasonError(T.reasonRequired);
    void run('return', async () => {
      await act('review', { params: { id: caseId }, body: { action: 'return', reason: text, runId } });
      setReturning(false);
      setReason('');
      notify.info(T.returnedToast(personaIn(caseId)));
    }, setReasonError);
  }

  const saveNote = () => run('note', async () => {
    const edit = await act('note', { params: { id: caseId }, body: { note: note.trim() } });
    setEdits((xs) => [edit, ...xs]);
    notify.info(T.noteSaved);
  }, setNoteError);

  return (
    <Card elevation="low">
      <VStack gap={4}>
        <HStack justify="between" vAlign="center" gap={2} wrap="wrap">
          <Text type="overline">{T.title}</Text>
          <StatusToken status={status} />
        </HStack>
        <Text type="supporting">{T.explain}</Text>
        {hasFlag && <Banner status="warning" title={T.flag} collapsible={false} />}
        {canAct && (
          <VStack gap={2}>
            <Button label={T.approve} variant="primary" size="lg" icon={<Icon icon="check" />} isLoading={busy === 'approve'} isDisabled={!!busy && busy !== 'approve'} onClick={approve} width="100%" />
            {!isReturning && <Button label={T.return} variant="destructive" isDisabled={!!busy} onClick={() => setReturning(true)} width="100%" />}
          </VStack>
        )}
        {canAct && isReturning && (
          <Card variant="red" padding={3}>
            <VStack gap={2}>
              <TextArea
                label={T.reason}
                description={T.reasonHint}
                value={reason}
                onChange={(v) => {
                  setReason(v);
                  setReasonError(undefined);
                }}
                rows={3}
                status={reasonError ? { type: 'error', message: reasonError } : undefined}
              />
              <HStack gap={2} justify="end">
                <Button label={T.cancel} variant="ghost" onClick={() => {
                  setReturning(false);
                  setReasonError(undefined);
                }} />
                <Button label={T.confirmReturn} variant="destructive" isLoading={busy === 'return'} onClick={sendBack} />
              </HStack>
            </VStack>
          </Card>
        )}
        {status === 'approved' && <Banner status="success" title={T.approved} collapsible={false} />}
        {(status === 'returned' || status === 'running' || status === 'draft') && <Banner status="info" title={T.rerunning} collapsible={false} />}
        <Divider />
        <VStack gap={2}>
          <TextArea
            label={T.note}
            description={noteLocked ? T.noteLocked : T.noteHint}
            value={note}
            onChange={(v) => {
              setNote(v);
              setNoteError(undefined);
            }}
            isReadOnly={noteLocked || !canAct}
            rows={3}
            status={noteError ? { type: 'error', message: noteError } : undefined}
          />
          {canAct && suggestion && !note && (
            <Card variant="muted" padding={3}>
              <VStack gap={1}>
                <Text type="overline">{T.suggestion}</Text>
                <Text type="supporting">{suggestion}</Text>
                <Button label={T.useSuggestion} size="sm" variant="ghost" onClick={() => setNote(suggestion)} />
              </VStack>
            </Card>
          )}
          {canAct && (
            <Button label={T.saveNote} isDisabled={note.trim() === rmNote.trim() || !!busy} isLoading={busy === 'note'} onClick={saveNote} width="100%" />
          )}
        </VStack>
        <History edits={edits} />
      </VStack>
    </Card>
  );
}
