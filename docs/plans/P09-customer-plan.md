# P09 · Màn khách 2: Phương án, Giấy tờ, Hỏi Bizziz

> **Tóm tắt.** Nửa sau của app khách: chờ chuyên viên → phương án nên vay hoặc chưa nên vay → giấy tờ cần chuẩn bị hoặc kế hoạch xoay tiền không vay → chat Hỏi Bizziz. Phương án chỉ mở sau khi chuyên viên duyệt [ASM §6.4-P1](../0.%20ASSIGNMENT.md:126).

Đợt 5, chạy song song với [P10](P10-console.md). Cần P06, P07, P08 xong. Đọc trước:
- [Luật chung](README.md#luật-chung-mọi-plan-đều-theo)
- Các khối `plan`, `offer`, `others`, `docsScreen`, `ask`, `QS` trong [main_logic.js](../../ref/prototype/main_logic.js)
- [kh_screens.html](../../ref/prototype/kh_screens.html)
- Ảnh mẫu trong [screens/](../../ref/prototype/screens/gallery.html)

## Làm gì, trong `apps/web/src/screens/customer/`

| Màn | Ảnh mẫu | Gọi API | Việc chính | Trace |
| --- | --- | --- | --- | --- |
| Chờ chuyên viên | [KH-Wait](../../ref/prototype/screens/KH-Wait.html) | `GET /dossier` trả 423 | Dòng thời gian, lý do phải chờ, việc làm được trong lúc chờ, Bizziz `waiting` | [ASM §6.4-P1](../0.%20ASSIGNMENT.md:126) |
| Phương án nên vay | [KH-Offer](../../ref/prototype/screens/KH-Offer.html) | `GET /dossier` | Phương án đầu: số tiền, khi nào cần, dùng vốn bao lâu, trả bằng nguồn nào (tên và ngày), tổng chi phí, rủi ro. Bên dưới: các cách khác và phương án VPBank kèm "khi nào VPBank tốt hơn". Bizziz `done` | [ASM §6.2-Recommend](../0.%20ASSIGNMENT.md:116), [§6.3](../0.%20ASSIGNMENT.md:118), [§2-Q3](../0.%20ASSIGNMENT.md:42) |
| Phương án chưa nên vay | [KH-NoLoan](../../ref/prototype/screens/KH-NoLoan.html) | `GET /dossier` | Lý do chưa nên vay, nói thẳng nhưng nhẹ nhàng; dẫn sang kế hoạch không vay | [ASM §2-Q4](../0.%20ASSIGNMENT.md:43) |
| Giấy tờ cần chuẩn bị | [KH-Docs](../../ref/prototype/screens/KH-Docs.html) | `GET /dossier` | Checklist đánh dấu "Đã có rồi", tóm tắt phương án, nút chia sẻ (chỉ hiện thông báo) | [ASM §2-Q5](../0.%20ASSIGNMENT.md:44) |
| Xoay tiền không cần vay | [KH-NoLoanPlan](../../ref/prototype/screens/KH-NoLoanPlan.html) | `GET /dossier` | Các bước xoay tiền kèm số tiền và ngày | [ASM §6.2-Evaluate](../0.%20ASSIGNMENT.md:115) |
| Hỏi Bizziz | [KH-Ask](../../ref/prototype/screens/KH-Ask.html) | `POST /ask` | 6 câu gợi ý (q4–q6 khóa đến khi duyệt), ô hỏi tự do, Bizziz `thinking` khi chờ, câu trả lời kèm số có nguồn, ghi rõ khi là câu mẫu | [ASM §2-Q1…Q5](../0.%20ASSIGNMENT.md:40) |

Luật riêng:
- **Không có nút vay, ký, giải ngân.** Hành động lớn nhất là "Gửi cho chuyên viên" hoặc "Chuẩn bị giấy tờ" [ASM §6.4-P2](../0.%20ASSIGNMENT.md:127).
- **Dòng miễn trừ.** Mọi màn có `<Disclaimer />`.
- **Chữ dễ hiểu.** Như P08: không mã nội bộ; "tiền về sau X ngày" thay cho "giải ngân".
- **Chọn đúng màn.** Mỗi loại khuyến nghị dẫn tới đúng màn:
  - `borrow`, `partial`, `not_eligible` → Phương án nên vay, rồi Giấy tờ;
  - `no_borrow` → Chưa nên vay, rồi Xoay tiền;
  - `none`, `none_thin` → "Anh/chị chưa cần vay", kèm lời khuyên giữ tiền.

## Xong khi

Đi trọn trên dữ liệu thật, ở cả 390 và 1440:

| Hồ sơ | Kết quả |
| --- | --- |
| SME0009 | Đi qua Chờ chuyên viên → (vai chuyên viên duyệt) → Phương án → Giấy tờ |
| SME0007 | Chưa nên vay → Xoay tiền |
| SME0119 | Chưa cần vay |
| SME1136, ngày nộp 15/12/2026 | Vay một phần |

Thêm vào đó:
- Trước khi duyệt, không màn khách nào lộ số tiền hay tên sản phẩm của khuyến nghị.
- Chat trả lời được cả 6 câu gợi ý ở chế độ mock. Câu ngoài phạm vi thì từ chối.
- So ảnh từng màn với ảnh mẫu; chỗ lệch ghi trong báo cáo cuối.
- Quét chữ như ở P08.
- Kiểm trace 0 lỗi.

## Không làm

Console (P10).
