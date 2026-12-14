# guard

Đứng giữa LLM và người dùng. Trượt một kiểm là dùng câu mẫu do code soạn, và `GuardVerdict` ghi lý do.

| Hàm | Kiểm gì | Trace |
| --- | --- | --- |
| `mask(text, dict)`, `leaks` | Thay tên doanh nghiệp, khách, nhà cung cấp, mã số thuế, số tài khoản bằng `SME…`, `KH-01`, `NCC-01`, `[MST]`, `[STK]`, không phân biệt hoa thường và dấu. Chạy trước khi gửi và trên kết quả công cụ | [ASM §6.4-P4](../../../../../docs/0.%20ASSIGNMENT.md:129) |
| `maskDict(smeId)` | Từ điển che cho một hồ sơ, theo các trường ở [DATA_MAPPING mục 10](../../../../../docs/4.%20DATA_MAPPING.md) | [ASM §Crit-Penalty](../../../../../docs/0.%20ASSIGNMENT.md:193) |
| `checkNumbers(text, allowed)` | Mọi con số (tiền, %, ngày, số đếm) phải có trong `display`, `formula` hoặc `value` của số code đã tính, đọc theo độ chính xác và đơn vị của chính nó | [ASM §6.4-P5](../../../../../docs/0.%20ASSIGNMENT.md:130) |
| `checkBanned(text)` | "phê duyệt", "được vay", "đã duyệt", "giải ngân", "ký hợp đồng"… kể cả viết hoa, không dấu, có dấu câu chen giữa | [ASM §6.4-P2](../../../../../docs/0.%20ASSIGNMENT.md:127) |
| `checkCodes(text)` | Không mã nội bộ trên màn khách: `SME…`, `T4`, `§`, mã hóa đơn, đơn hàng | [ASM §6.4-P2](../../../../../docs/0.%20ASSIGNMENT.md:127) |
| `withDisclaimer` | Code thêm câu "Đây là tư vấn, chưa phải quyết định cấp tín dụng." | [ASM §6.4-P2](../../../../../docs/0.%20ASSIGNMENT.md:127) |

`guardText(text, { allowed, dict, customer })` chạy cả bộ; `customer: false` (ghi chú cho chuyên viên) bỏ kiểm từ cấm và mã.

ASSUMPTION: `bank_transactions.doi_tac` được che khi là khách hoặc nhà cung cấp; tên ngân hàng và nhãn chi phí ("Điện nước") giữ nguyên.

Khối thư viện, không có `atom`. Test: `guard.test.ts` (che đủ trường mục 10 của 4 tình huống, bắt số bịa, bắt từ cấm).
