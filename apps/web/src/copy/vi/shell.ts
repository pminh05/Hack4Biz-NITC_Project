// The chrome around the screens: the console rail and its phone header, the customer web header.

export const shell = {
  console: {
    badge: 'Console',
    nav: 'Điều hướng console',
    screens: 'Màn hình',
    users: {
      rm: { name: 'Tuấn', role: 'Chuyên viên khách hàng doanh nghiệp', short: 'Chuyên viên Tuấn' },
      ops: { name: 'Vận hành', role: 'Tham số, kiểm thử, nhật ký', short: 'Vận hành' },
    },
    // The five protections of every flow [ASM §6.4-P1…P5], folded at the foot of the rail.
    guards: {
      title: 'Bảo vệ khách hàng',
      summary: (on: number, all: number) => `${on}/${all} lớp đang bật`,
      items: [
        'Chuyên viên duyệt trước khi khách thấy lời tư vấn',
        'Không hứa vay, không có nút giải ngân hay ký',
        'Hỏi ý khách trước khi đọc dữ liệu',
        'Ẩn tên khách hàng, nhà cung cấp và mã số thuế',
        'Con số nào cũng truy được về dữ liệu gốc',
      ],
    },
    /** Short labels for the phone's screen chips. */
    chips: { overview: 'Tổng quan', queue: 'Danh mục', case: 'Hồ sơ đang mở', params: 'Tham số', tests: 'Kiểm thử', trace: 'Dấu vết', log: 'Nhật ký' },
  },
  app: {
    notifications: 'Thông báo',
  },
} as const;
