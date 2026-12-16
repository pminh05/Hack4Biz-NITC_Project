// The floating demo button and its panel: presenter controls over both shells.
import type { Role } from '@biz/contracts';

export type CaseCopy = { tag: string; title: string; name: string; label: string; story: string };

export const demo = {
  badge: 'Bản demo',
  fab: 'Mở bảng điều khiển demo',
  fabTip: 'Bản demo: đổi vai, hồ sơ mẫu. Kéo để dời nút.',
  panel: 'Bảng điều khiển demo',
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
  /** A customer screen waiting on the other customer role ("Xem với vai Kế toán"). */
  asRole: 'Xem với vai {role}',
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
} as const;
