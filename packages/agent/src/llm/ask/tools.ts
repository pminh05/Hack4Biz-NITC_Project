import { byLang, type CaseStatus } from '@biz/contracts';
import { brief, dossierFacts, healthFacts, type DossierInput, type Fact } from '../facts.ts';
import type { Tool } from '../job.ts';

// [ASM §2-Q3] Read-only tools for `ask`: they return results the code already computed and cannot
// change anything. Before the RM approves, the recommendation stays hidden [ASM §6.4-P1].

export const AWAITING_RM = 'AWAITING_RM';
const NO_ARGS = { type: 'object', properties: {}, additionalProperties: false };

export type AskView = { ev: DossierInput; status: CaseStatus };

const T = byLang({
  en: {
    health: 'The 26-week cash flow and the causes of a shortfall, worked out by code: is cash short, from which week, how much, for how long, why.',
    dossier: 'The advice: borrow or not, the option, amount, cost, repayment source, documents, ways without borrowing. Returns AWAITING_RM while the relationship manager has not reviewed it.',
    waiting: 'The advice is waiting for your VPBank relationship manager to review it.',
    explain: 'Where one figure comes from and how it is worked out. Pass an id from getHealth or getDossier.',
  },
  vi: {
    health: 'Dòng tiền 26 tuần và nguyên nhân thiếu tiền, do code tính: có thiếu không, từ tuần nào, bao nhiêu, bao lâu, vì sao.',
    dossier: 'Lời tư vấn: nên vay hay không, phương án, số tiền, chi phí, nguồn trả, giấy tờ, cách không vay. Trả AWAITING_RM khi chuyên viên chưa xem lại.',
    waiting: 'Lời tư vấn đang chờ chuyên viên VPBank xem lại.',
    explain: 'Một con số lấy từ đâu và tính thế nào. Truyền id lấy từ getHealth hoặc getDossier.',
  },
});
export type AskTools = { tools: Tool[]; visible: Fact[]; state: { awaitingRm: boolean; read: boolean } };

/** What the customer may see: the health figures always, the recommendation only once approved. */
export function visibleFacts({ ev, status }: AskView): Fact[] {
  return status === 'approved' ? dossierFacts(ev) : healthFacts(ev);
}

export function askTools(view: AskView): AskTools {
  const visible = visibleFacts(view);
  const t = T();
  const state = { awaitingRm: false, read: false }; // read: the model looked at the case
  const tools: Tool[] = [
    {
      name: 'getHealth',
      description: t.health,
      parameters: NO_ARGS,
      run: () => {
        state.read = true;
        return { facts: brief(healthFacts(view.ev)) };
      },
    },
    {
      name: 'getDossier',
      description: t.dossier,
      parameters: NO_ARGS,
      run: () => {
        state.read = true;
        if (view.status !== 'approved') {
          state.awaitingRm = true;
          return { status: AWAITING_RM, message: t.waiting };
        }
        return { status: 'APPROVED', facts: brief(dossierFacts(view.ev)) };
      },
    },
    {
      name: 'explainNumber',
      description: t.explain,
      parameters: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'], additionalProperties: false },
      run: ({ id }) => {
        state.read = true;
        const x = visible.find((v) => v.id === id);
        return x ? { id: x.id, label: x.label, display: x.display, source: x.source, formula: x.formula } : { error: 'NOT_FOUND' };
      },
    },
  ];
  return { tools, visible, state };
}
