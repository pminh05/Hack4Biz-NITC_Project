# guard

Đứng giữa LLM và người dùng. Trượt một kiểm là dùng câu mẫu do code soạn, và `GuardVerdict` ghi lý do.

| Hàm | Kiểm gì | Trace |
| --- | --- | --- |
| `mask(text, dict)`, `leaks` | Thay tên doanh nghiệp, khách, nhà cung cấp, mã số thuế, số tài khoản bằng `SME…`, `KH-01`, `NCC-01`, `[MST]`, `[STK]`, không phân biệt hoa thường và dấu. Chạy trước khi gửi và trên kết quả công cụ | [ASM §6.4-P4](../../../../../docs/0.%20ASSIGNMENT.md:129) |
| `maskDict(smeId)` | Từ điển che cho một hồ sơ, theo các trường ở [DATA_MAPPING mục 10](../../../../../docs/4.%20DATA_MAPPING.md) | [ASM §Crit-Penalty](../../../../../docs/0.%20ASSIGNMENT.md:193) |
| `checkNumbers(text, allowed)` | Mọi con số (tiền, %, ngày, số đếm) phải có trong `display`, `formula` hoặc `value` của số code đã tính. Chỉ nhận làm tròn tới độ chính xác của `display` hoặc mịn hơn ("5,31 tỷ" thì "5,3 tỷ", "5 tỷ" trượt). Số viết bằng chữ trước tỷ/triệu/nghìn/% ("năm tỷ", "mười phần trăm", "vài tỷ", "chục triệu") trượt | [ASM §6.4-P5](../../../../../docs/0.%20ASSIGNMENT.md:130) |
| `checkBanned(text)` | `findBanned` của `@biz/contracts` (một danh sách chung với self-test và test web): "phê duyệt", "được vay", "đã duyệt", "thông qua khoản vay", "chấp thuận", "cấp vốn", "giải ngân", "ký kết hợp đồng", "approved"… kể cả viết hoa, không dấu, có dấu câu chen giữa | [ASM §6.4-P2](../../../../../docs/0.%20ASSIGNMENT.md:127) |
| `checkCodes(text)` | `findCodes` của `@biz/contracts`: không mã nội bộ trên màn khách: `SME…`, `T4`, `§`, mã hóa đơn, đơn hàng | [ASM §6.4-P2](../../../../../docs/0.%20ASSIGNMENT.md:127) |
| `talksLoan(text)` | Có chữ "vay" hay "lãi suất": câu khách đọc trước khi chuyên viên duyệt (sức khỏe dòng tiền, Hỏi Bizziz) không được nói tới vay | [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126) |
| `withDisclaimer` | Code thêm câu "This is advice, not a lending decision." (tiếng Anh, mặc định) hoặc "Đây là tư vấn, chưa phải quyết định cấp tín dụng." (`APP_LANG=vi`) | [ASM §6.4-P2](../../../../../docs/0.%20ASSIGNMENT.md:127) |

`guardText(text, { allowed, dict, customer })` chạy cả bộ; `customer: false` (ghi chú cho chuyên viên) bỏ kiểm từ cấm và mã.

ASSUMPTION: `bank_transactions.doi_tac` được che khi là khách hoặc nhà cung cấp; tên ngân hàng và nhãn chi phí ("Điện nước") giữ nguyên.

Khối thư viện, không có `atom`. Test: `guard.test.ts` (che đủ trường mục 10 của 4 tình huống, bắt số bịa, bắt từ cấm).
