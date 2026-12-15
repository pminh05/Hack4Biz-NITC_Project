import { lookup, type Fact } from '../facts.ts';
import { lower } from '../format.ts';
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

export function intentOf(question: string): Intent {
  const q = fold(question);
  return RULES.find(([, re]) => re.test(q))?.[0] ?? 'out';
}

export const AWAITING_TEXT =
  'Dạ, lời tư vấn về vay đang chờ chuyên viên VPBank xem lại. Anh/chị sẽ nhận thông báo khi xong; trong lúc chờ, em trả lời được các câu về dòng tiền.';
const OUT_TEXT =
  'Dạ, em chỉ trả lời về dòng tiền và vốn lưu động của doanh nghiệp anh/chị, từ số liệu đã tính. Anh/chị thử hỏi: "Công ty có thiếu tiền không?"';

const list = (facts: Fact[], prefix: string) => facts.filter((x) => new RegExp(`^${prefix}\\d+$`).test(x.id));

export function answerText(intent: Intent, { ev, status }: AskView, facts: Fact[]): string {
  if (intent === 'out') return OUT_TEXT;
  if (NEEDS_RM.includes(intent) && status !== 'approved') return AWAITING_TEXT;
  const d = lookup(facts);
  const { cf, type } = ev;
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
      return causes.length ? causes.map((x) => `${x.label.replace('Nguyên nhân: ', '').replace(/^./, (c) => c.toUpperCase())}: ${lower(x.display)}.`).join(' ') : 'Dạ, không có nguyên nhân thiếu tiền.';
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
      return (d('latestSubmit') ? `Nộp trước ${d('latestSubmit')}. ` : '') + (d('docsMissing') === 'Đã đủ' ? 'Đã đủ giấy tờ.' : `Còn thiếu ${d('docsMissing')}.`);
  }
}
