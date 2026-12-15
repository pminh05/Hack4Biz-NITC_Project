// Shared by every screen: brand, disclaimer, the <Num> sheet, the chart, error messages.
import type { ErrorCode } from '@biz/contracts';

export const shared = {
  brand: 'Biziness',
  disclaimer: 'Đây là tư vấn, chưa phải quyết định cấp tín dụng.',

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
    INTERNAL: 'Máy chủ gặp lỗi. Thử lại sau ít phút.',
    NETWORK: 'Không kết nối được máy chủ.',
    BAD_RESPONSE: 'Máy chủ trả về dữ liệu không đọc được.',
    UNKNOWN: 'Có lỗi chưa rõ. Thử lại sau ít phút.',
  } satisfies Record<ErrorCode | 'NETWORK' | 'BAD_RESPONSE' | 'UNKNOWN', string>,
  serverDown: 'Không kết nối được máy chủ',
  serverDownBody: 'Kiểm tra máy chủ API đã chạy chưa, rồi tải lại trang.',
  retry: 'Thử lại',
} as const;
