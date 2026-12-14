// Every Vietnamese string the app shows, grouped by screen. Customer copy keeps the
// prototype voice: short, "anh/chị", no internal codes. [ASM §6.4-P2] never "phê duyệt",
// "được vay" or "giải ngân" on a customer screen (checked by vi.test.ts).
import type { ErrorCode, Role } from '@biz/contracts';

export type CaseCopy = { tag: string; title: string; name: string; label: string; story: string };

export const vi = {
  brand: 'Biziness',
  disclaimer: 'Đây là tư vấn, chưa phải quyết định cấp tín dụng.',

  // Demo bar and role-play guide: presenter chrome, shown above both shells.
  demo: {
    badge: 'Bản demo',
    bar: 'Thanh demo',
    roleLabel: 'Xem với vai',
    roles: { owner: 'Chủ doanh nghiệp', accountant: 'Kế toán', rm: 'Chuyên viên VPBank', ops: 'Vận hành' } satisfies Record<Role, string>,
    caseLabel: 'Hồ sơ mẫu',
    frameLabel: 'Khung xem',
    frames: { phone: 'Điện thoại', web: 'Web' },
    reset: 'Đặt lại',
    resetDone: 'Đã đặt lại dữ liệu demo.',
    playing: 'Bạn đang nhập vai',
    story: 'Tình huống',
    hint: 'Mọi con số do code tính từ dữ liệu mẫu. Bấm số có gạch chấm để xem nguồn và cách tính.',
    // PERSONA, CASE_LABEL, STORY of ref/prototype/main_logic.js
    cases: {
      SME0009: { tag: 'S1', title: 'anh', name: 'Minh', label: 'Sắp thiếu tiền, có nhiều cách vay', story: 'Sắp tới có khoản chi lớn ngày 25/12. Anh muốn biết công ty có thiếu tiền không, và nếu cần vay thì nên chọn đâu.' },
      SME1091: { tag: 'S2', title: 'chị', name: 'Lan', label: 'Chỉ làm việc với VPBank', story: 'Công ty chỉ làm việc với VPBank. Chị muốn biết có cần vay không, và gói nào của VPBank hợp.' },
      SME0007: { tag: 'S3', title: 'anh', name: 'Hùng', label: 'Lỗ kéo dài, định vay thêm', story: 'Tài khoản cứ hụt dần. Anh định vay thêm cho đỡ căng.' },
      SME1136: { tag: 'S4', title: 'chị', name: 'Hoa', label: 'Đơn may cần vốn trước 23/12', story: 'Vừa ký một đơn may lớn, cần tiền làm đơn trước 23/12; bên mua trả tiền sau khi nhận hàng.' },
      SME1123: { tag: 'E1', title: 'anh', name: 'Phong', label: 'Cần vốn cho một đơn đang lỗ', story: 'Có một đơn gia công mới, cần vốn làm đơn trước 23/12.' },
      SME0119: { tag: 'E2', title: 'chị', name: 'Thảo', label: 'Không thiếu tiền, có tuần sát đáy', story: 'Muốn chắc cuối năm không thiếu tiền, đang tính mở sẵn một khoản vay cho yên tâm.' },
      SME1301: { tag: 'E3', title: 'cô', name: 'Sáu', label: 'Hộ kinh doanh mới mở', story: 'Hộ kinh doanh mới mở, hai người làm. Cô muốn có thêm vốn nhập hàng.' },
    } satisfies Record<string, CaseCopy>,
  },

  // Customer app (owner, accountant).
  app: {
    nav: 'Điều hướng chính',
    tabs: { home: 'Tổng quan', cash: 'Dòng tiền', plan: 'Phương án', ask: 'Hỏi Bizziz' },
    screens: {
      welcome: 'Chào mừng',
      connect: 'Cho Bizziz đọc dữ liệu',
      check: 'Kiểm số liệu',
      analyzing: 'Bizziz đang phân tích',
      home: 'Tổng quan',
      cash: 'Dòng tiền',
      plan: 'Phương án',
      docs: 'Giấy tờ cần chuẩn bị',
      ask: 'Hỏi Bizziz',
    },
    building: 'Đang xây',
    buildingBody: 'Màn này đang được làm, sẽ có ở bản sau.',
  },

  // Console (VPBank relationship manager, operations).
  console: {
    badge: 'Console',
    nav: 'Điều hướng console',
    users: {
      rm: { name: 'RM Tuấn', role: 'Chuyên viên KHDN · RM-07' },
      ops: { name: 'Vận hành', role: 'Tham số, kiểm thử, nhật ký' },
    },
    items: { queue: 'Hàng đợi duyệt', case: 'Hồ sơ đang mở', params: 'Tham số', tests: 'Kiểm thử và bảo vệ', log: 'Nhật ký' },
    guardsTitle: '5 lớp bảo vệ đang bật',
    guards: [
      ['P1', 'Chuyên viên duyệt trước khi khách thấy lời tư vấn'],
      ['P2', 'Không hứa vay, không nút giải ngân hay ký'],
      ['P3', 'Ghi nhận đồng ý trước khi đọc dữ liệu'],
      ['P4', 'Che tên khách, nhà cung cấp, mã số thuế'],
      ['P5', 'Mọi con số truy được về dòng dữ liệu'],
    ],
    heads: {
      queue: { crumb: 'Hàng đợi', title: 'Hồ sơ tư vấn chờ duyệt', sub: 'Bizziz soạn lời tư vấn; chuyên viên đọc và duyệt trước khi khách thấy.', code: 'ASM §6.4-P1' },
      case: { crumb: 'Hàng đợi / Hồ sơ', title: 'Hồ sơ đang mở', sub: 'Dòng tiền, khuyến nghị và giấy tờ của hồ sơ đang chọn.', code: 'ASM §6.4-P1 · §AppC-N12' },
      params: { crumb: 'Vận hành', title: 'Tham số', sub: 'Đổi một tham số, cả 7 hồ sơ tính lại ngay.', code: 'ASM §5.3 · §8.1' },
      tests: { crumb: 'Vận hành', title: 'Kiểm thử và bảo vệ', sub: 'Bài kiểm tự chạy trên engine đang dùng.', code: 'ASM §Crit-MVP · §6.4' },
      log: { crumb: 'Vận hành', title: 'Nhật ký', sub: 'Ai làm gì, lúc nào, trên hồ sơ nào.', code: 'ASM §6.4-P1 · §6.4-P5' },
    },
  },

  // <Num>: where a figure comes from [ASM §6.4-P5].
  num: {
    sheet: 'Con số này từ đâu?',
    open: (display: string) => `${display}, xem nguồn và cách tính`,
    formula: 'Cách tính',
    source: 'Lấy từ',
    table: 'Bảng',
    column: 'Cột',
    rows: 'Dòng',
  },

  chart: {
    week: (k: number) => `Tuần ${k}`,
    line: 'Mức nên giữ',
  },

  // ApiError codes of @biz/contracts, plus what the client itself can hit.
  errors: {
    CONSENT_REQUIRED: 'Anh/chị cần đồng ý cho Bizziz đọc dữ liệu trước.',
    AWAITING_RM: 'Chuyên viên VPBank đang xem lại lời tư vấn. Anh/chị sẽ nhận thông báo khi xong.',
    INVALID_STATE: 'Bước này chưa làm được lúc này. Tải lại để xem trạng thái mới nhất.',
    REASON_REQUIRED: 'Cần ghi lý do trước khi trả lại.',
    LLM_UNAVAILABLE: 'Bizziz đang bận. Câu trả lời dưới đây do hệ thống soạn sẵn.',
    NOT_FOUND: 'Không tìm thấy hồ sơ này.',
    FORBIDDEN_ROLE: 'Vai đang chọn không làm được thao tác này.',
    INVALID_INPUT: 'Thông tin nhập chưa hợp lệ. Kiểm tra lại rồi gửi.',
    NETWORK: 'Không kết nối được máy chủ.',
    BAD_RESPONSE: 'Máy chủ trả về dữ liệu không đọc được.',
    UNKNOWN: 'Có lỗi chưa rõ. Thử lại sau ít phút.',
  } satisfies Record<ErrorCode | 'NETWORK' | 'BAD_RESPONSE' | 'UNKNOWN', string>,
  serverDown: 'Không kết nối được máy chủ',
  serverDownBody: 'Kiểm tra máy chủ API đã chạy chưa, rồi tải lại trang.',
  retry: 'Thử lại',
} as const;

export type AppScreen = keyof typeof vi.app.screens;
export type ConsoleScreen = keyof typeof vi.console.items;
