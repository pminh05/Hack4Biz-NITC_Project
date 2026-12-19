import type { TracedItem } from '@biz/contracts';
import { useState } from 'react';
import { call, messageOf } from '../../api.ts';
import { ui } from '../../copy/index.ts';
import { useStored } from '../../lib/stored.ts';
import { useCase } from '../../useCase.tsx';

// POST /ask: Bizziz answers from the case's computed figures and names the ones it used
// (numberIds). `fallback` means the code-written sentence answered [ASM §2-Q3].

/** The server's sentence at the end of each answer, in whatever words it uses ("Đây là tư vấn, chưa phải quyết định …", "This is advice, not a …"). */
const DISCLAIMER = /\s*Đây là (?:lời )?tư vấn, chưa phải quyết định[^.]*\.|\s*This is (?:only )?advice, not a (?:lending )?decision[^.]*\./g;

export type Turn = { q: string; a: string; ids: string[]; isTemplate: boolean; isError?: boolean };

/**
 * The conversation for this case, run and status (kept for the tab), the question in flight, and ask(). runId is
 * the analysis the answers come from (GET /health): a demo reset or a rerun starts a clean chat; null waits for it.
 */
export function useAsk(runId: string | null) {
  const { caseId, role, item } = useCase();
  const [turns, setTurns] = useStored<Turn[]>(`biz.ask.${caseId}.${role}.${runId}.${item?.status}`, []);
  const [pending, setPending] = useState<string | null>(null);
  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || pending || !runId) return;
    setPending(question);
    try {
      const r = await call('ask', { role, params: { id: caseId }, body: { question } });
      // The screen already shows the disclaimer under the chat; one line per answer is noise.
      const a = r.answer.replace(ui.disclaimer, '').replace(DISCLAIMER, '').trim();
      setTurns((t) => [...t, { q: question, a, ids: r.numberIds, isTemplate: r.fallback }]);
    } catch (e) {
      setTurns((t) => [...t, { q: question, a: messageOf(e), ids: [], isTemplate: false, isError: true }]);
    } finally {
      setPending(null);
    }
  };
  /** "Cuộc trò chuyện mới": an empty chat for this case and run. */
  const reset = () => setTurns(() => []);
  return { turns, pending, ask, reset };
}

/** The traced figures an answer quotes, found among the screen's labelled figures, once each. */
export function figuresFor(ids: readonly string[], items: readonly TracedItem[]): TracedItem[] {
  const out = new Map<string, TracedItem>();
  for (const id of ids) {
    const x = items.find((k) => k.key === id);
    if (x && !out.has(x.value.display + x.label)) out.set(x.value.display + x.label, x);
  }
  return [...out.values()];
}
