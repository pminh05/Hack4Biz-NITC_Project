import { byLang, lang } from '@biz/contracts';
import { factWords, lookup, type Fact } from '../facts.ts';
import { cap, lower } from '../format.ts';
import { fold } from '../guard/index.ts';
import type { AskView } from './tools.ts';

// Code-written answers for mock mode and guard failures, in the voice of QS q1–q6 of
// ref/prototype/main_logic.js. The question picks an intent by keywords, never by an LLM.

export type Intent = 'q1' | 'q2' | 'q3' | 'q4' | 'q5' | 'q6' | 'out';
export const NEEDS_RM: Intent[] = ['q4', 'q5', 'q6']; // advice: hidden until the RM approves [ASM §6.4-P1]

const RULES: [Intent, RegExp][] = [
  ['q5', /khong vay|neu khong .*vay|cach khac|xoay tien/],
  ['q6', /giay to|ho so|chuan bi gi|chung tu|nop gi/],
  ['q4', /phuong an|vi sao chon|tai sao chon|nen vay|vay o dau|vay bao nhieu|san pham|khoan vay|lai suat|chi phi vay|\bvay\b/],
  ['q2', /khi nao|bao lau|tuan nao|luc nao|bao gio|keo dai/],
  ['q3', /vi sao|tai sao|nguyen nhan|do dau|ly do/],
  ['q1', /thieu tien|co thieu|du tien|so du|dong tien|tien mat|am tien|hut tien/],
];
// English questions, tried before the Vietnamese rules when the product runs in English.
const RULES_EN: [Intent, RegExp][] = [
  ['q5', /without (a )?(loan|borrowing)|(not|n['’]t|never) borrow|instead of (a loan|borrowing)|other ways?|another way/],
  ['q6', /documents?|papers?|paperwork|\bfile\b|what (do|should) i (need to )?(prepare|submit|send)/],
  ['q4', /option|why (did you |this|that )?(choose|chose|pick)|recommend|should i borrow|how much (can|should) i borrow|where (to|should i|can i) borrow|product|\bloans?\b|interest|\brates?\b|cost of borrowing|\bborrow/],
  ['q2', /\bwhen\b|how long|which weeks?|until when|how many weeks/],
  ['q3', /\bwhy\b|cause|reason|because/],
  ['q1', /short of cash|run(ning)? (out|short)|enough (cash|money)|cash ?flow|balance|\bcash\b|shortfall|\bshort\b/],
];

export function intentOf(question: string): Intent {
  const q = fold(question);
  return (lang() === 'en' ? [...RULES_EN, ...RULES] : RULES).find(([, re]) => re.test(q))?.[0] ?? 'out';
}

const T = byLang({
  en: {
    awaiting: 'The advice on borrowing is waiting for your VPBank relationship manager to review it. You will get a notification when it is done; meanwhile, I can answer questions about your cash flow.',
    out: 'I only answer questions about your business\'s cash flow and working capital, from the figures already worked out. Try asking: "Am I short of cash?"',
  },
  vi: {
    awaiting: 'Dạ, lời tư vấn về vay đang chờ chuyên viên VPBank xem lại. Anh/chị sẽ nhận thông báo khi xong; trong lúc chờ, em trả lời được các câu về dòng tiền.',
    out: 'Dạ, em chỉ trả lời về dòng tiền và vốn lưu động của doanh nghiệp anh/chị, từ số liệu đã tính. Anh/chị thử hỏi: "Công ty có thiếu tiền không?"',
  },
});

const list = (facts: Fact[], prefix: string) => facts.filter((x) => new RegExp(`^${prefix}\\d+$`).test(x.id));

export function answerText(intent: Intent, view: AskView, facts: Fact[]): string {
  if (intent === 'out') return T().out;
  if (NEEDS_RM.includes(intent) && view.status !== 'approved') return T().awaiting;
  return (lang() === 'en' ? answerEn : answerVi)(intent, view, facts);
}

function answerVi(intent: Intent, { ev }: AskView, facts: Fact[]): string {
  const d = lookup(facts);
  const { cf, type } = ev;
  const w = factWords();
  switch (intent) {
    case 'q1':
      if (cf.status === 'deficit')
        return `Dạ có. Số dư dự kiến xuống âm từ tuần ${d('firstNeg')}` +
          (cf.minWeek === cf.firstNeg ? ` và thấp nhất ngay tuần đó, ${d('minB')}.` : `, thấp nhất ${d('minB')} vào tuần ${d('minWeek')}.`) +
          ` Cộng mức nên giữ ${d('buffer')}, anh/chị cần chuẩn bị khoảng ${d('need')}.`;
      if (cf.status === 'thin') return `Dạ không tuần nào âm. Nhưng có ${d('thinWeeks')} số dư dưới mức nên giữ ${d('buffer')}. Mức nên giữ tính riêng, không phải khoản thiếu thật.`;
      return 'Dạ không. Số dư luôn trên mức nên giữ trong 26 tuần tới.';
    case 'q2':
      if (!cf.firstNeg) return 'Dạ, không có tuần nào số dư âm trong 26 tuần tới.';
      return `Bắt đầu từ tuần ${d('firstNeg')}, kéo dài ${d('negWeeks')}` +
        (cf.returnsPositive ? `, hết âm sau tuần ${d('lastNeg')}.` : '; theo dự báo số dư chưa trở lại dương trong 26 tuần.') +
        (d('critical') ? ` ${cf.criticalAssumed ? 'Ngày cần tiền tạm tính là' : 'Khoản chi lớn nhất rơi vào'} ${d('critical')}.` : '');
    case 'q3': {
      const causes = list(facts, 'cause');
      return causes.length ? causes.map((x) => `${x.label.replace(w.cause, '').replace(/^./, (c) => c.toUpperCase())}: ${lower(x.display)}.`).join(' ') : 'Dạ, không có nguyên nhân thiếu tiền.';
    }
    case 'q4':
      if (ev.top)
        return `Phủ ${d('cover')} số tiền cần, chi phí khoảng ${d('cost')}. Tiền về khoảng ${d('disb')}` +
          (d('critical') ? `, kịp khoản chi lớn ngày ${d('critical')}.` : '.') +
          (type === 'partial' ? ` Khoản này chỉ phủ một phần, còn thiếu khoảng ${d('remaining')}.` : '');
      return `${d('type')}. ${list(facts, 'gate').map((x) => x.display).join(' ')}`.trim();
    case 'q5': {
      const nl = list(facts, 'nl');
      return nl.length ? `Có ${d('nonLoanCount')}, mỗi cách cần anh/chị xác nhận với đối tác: ${nl.map((x) => lower(x.label)).join('; ')}.` : 'Dạ, không cần làm gì thêm.';
    }
    case 'q6':
      if (!ev.top) return 'Chưa cần hồ sơ vay. Kế hoạch từng bước ở mục Phương án.';
      return (d('latestSubmit') ? `Nộp trước ${d('latestSubmit')}. ` : '') + (d('docsMissing') === w.docsDone ? 'Đã đủ giấy tờ.' : `Còn thiếu ${d('docsMissing')}.`);
    default:
      return T().out;
  }
}

// Bizziz says "I", the owner is "you" (8. ENGLISH_COPY).
function answerEn(intent: Intent, { ev }: AskView, facts: Fact[]): string {
  const d = lookup(facts);
  const { cf, type } = ev;
  const w = factWords();
  switch (intent) {
    case 'q1':
      if (cf.status === 'deficit')
        return `Yes. Your balance is expected to go negative from the week of ${d('firstNeg')}` +
          (cf.minWeek === cf.firstNeg ? ` and is lowest that same week, at ${d('minB')}.` : `, at its lowest ${d('minB')} in the week of ${d('minWeek')}.`) +
          ` With the recommended cash buffer of ${d('buffer')}, you need to prepare about ${d('need')}.`;
      if (cf.status === 'thin') return `No week goes negative. But ${d('thinWeeks')} have a balance below the recommended cash buffer of ${d('buffer')}. The cash buffer is counted on its own; it is not a real shortfall.`;
      return 'No. Your balance stays above the recommended cash buffer for the next 26 weeks.';
    case 'q2':
      if (!cf.firstNeg) return 'No week has a negative balance in the next 26 weeks.';
      return `It starts in the week of ${d('firstNeg')} and lasts ${d('negWeeks')}` +
        (cf.returnsPositive ? `, ending after the week of ${d('lastNeg')}.` : '; on the forecast, the balance does not turn positive within 26 weeks.') +
        (d('critical') ? ` ${cf.criticalAssumed ? 'The date cash is needed is assumed to be' : 'The major payment falls on'} ${d('critical')}.` : '');
    case 'q3': {
      const causes = list(facts, 'cause');
      return causes.length ? causes.map((x) => `${cap(x.label.replace(w.cause, ''))}: ${lower(x.display)}.`).join(' ') : 'Nothing is causing a cash shortfall.';
    }
    case 'q4':
      if (ev.top)
        return `It covers ${d('cover')} of the funding need, at a cost of about ${d('cost')}. Funds arrive around ${d('disb')}` +
          (d('critical') ? `, in time for the major payment on ${d('critical')}.` : '.') +
          (type === 'partial' ? ` This covers only part of it; about ${d('remaining')} is still uncovered.` : '');
      return `${d('type')}. ${list(facts, 'gate').map((x) => x.display).join(' ')}`.trim();
    case 'q5': {
      const nl = list(facts, 'nl');
      return nl.length ? `I found ${d('nonLoanCount')}; you need to confirm each one with the partner: ${nl.map((x) => lower(x.label)).join('; ')}.` : 'There is nothing more you need to do.';
    }
    case 'q6':
      if (!ev.top) return 'You do not need a loan file yet. The step-by-step plan is under Options.';
      return (d('latestSubmit') ? `Submit by ${d('latestSubmit')}. ` : '') + (d('docsMissing') === w.docsDone ? 'All documents are in.' : `Still missing ${d('docsMissing')}.`);
    default:
      return T().out;
  }
}
