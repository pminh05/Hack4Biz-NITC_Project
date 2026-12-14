# P10 · Console chuyên viên và Vận hành

> **Tóm tắt.** Console kiểu Stripe cho chuyên viên VPBank (hàng đợi, duyệt lời tư vấn) và cho Vận hành (tham số, kiểm thử, nhật ký, dấu vết agent). Đây là chỗ người dùng nhìn thấy và kiểm soát agent [ASM §6.4-P1](../0.%20ASSIGNMENT.md:126), [§6.4-P5](../0.%20ASSIGNMENT.md:130).

Đợt 5, chạy song song với [P09](P09-customer-plan.md). Cần P06 và P07 xong. Đọc trước:
- [Luật chung](README.md#luật-chung-mọi-plan-đều-theo)
- Khối RM và Ops trong [main_logic.js](../../ref/prototype/main_logic.js) và [tpl_new.html](../../ref/prototype/tpl_new.html)
- Ảnh [RM-Queue](../../ref/prototype/screens/RM-Queue.html), [RM-Review](../../ref/prototype/screens/RM-Review.html), [OPS-Params](../../ref/prototype/screens/OPS-Params.html), [OPS-Tests](../../ref/prototype/screens/OPS-Tests.html), [OPS-Log](../../ref/prototype/screens/OPS-Log.html)

## Làm gì, trong `apps/web/src/screens/console/`

| Màn | Vai | Gọi API | Việc chính |
| --- | --- | --- | --- |
| Hàng đợi | Chuyên viên | `GET /cases` | Ô số liệu tổng, bảng hồ sơ: trạng thái, loại khuyến nghị dự kiến, cờ kế toán, chờ bao lâu |
| Duyệt lời tư vấn | Chuyên viên | `GET /health`, `GET /dossier`, `POST /review`, `PATCH /note` | Hai cột. Trái: sức khỏe, khuyến nghị, giấy tờ, kế hoạch; mỗi số có nguồn; xem được lý do loại từng sản phẩm. Phải, cố định khi cuộn: thẻ quyết định Duyệt hoặc Trả lại (bắt buộc lý do), ghi chú có lịch sử, phần "Khách sẽ thấy". Trên điện thoại chia 3 tab như prototype |
| Tham số | Vận hành | `GET`, `PUT /params` | Sửa tham số ĐỀ XUẤT, thấy ngay 7 hồ sơ mẫu đổi loại khuyến nghị ra sao |
| Kiểm thử | Vận hành | `GET /selftest` | 13 bài kiểm: đạt hay trượt, chi tiết, nút chạy lại |
| Nhật ký | Vận hành, Chuyên viên | `GET /audit` | Lọc theo hồ sơ, theo thời gian; tên đã che |
| **Dấu vết agent** (mới) | Vận hành | `GET /runs/{id}/trace` | Cho mỗi lượt chạy: 10 bước theo dòng thời gian (thời gian, tóm tắt vào ra, trạng thái), từng lời gọi LLM (việc, model, token, chi phí, có dùng dự phòng không, guardrail đạt hay trượt và lý do), tổng chi tiêu so với trần |

Màn Dấu vết agent không có trong prototype. Thiết kế cùng kiểu với console hiện có: bảng dòng, không bọc thẻ cho từng dòng, chi tiết mở ra tại chỗ.

Luật riêng:
- **Chữ dành cho chuyên viên** được phép dùng thuật ngữ ngân hàng. Mã § chỉ hiện ở màn Kiểm thử và Dấu vết, vì đó là màn kỹ thuật.
- **"Duyệt" là duyệt lời tư vấn.** Nút ghi "Duyệt lời tư vấn". Không có chữ nào ngụ ý duyệt khoản vay [ASM §6.4-P2](../0.%20ASSIGNMENT.md:127).
- **Chuyên viên không sửa số.** Muốn đổi số thì Trả lại.

## Xong khi

- Trên dữ liệu thật:
  - Chuyên viên duyệt SME0009 thì vai khách thấy phương án ngay.
  - Trả lại SME1091 kèm lý do thì Bizziz chạy lại, và hồ sơ quay về hàng đợi.
  - Đặt ngày nộp 15/12 ở Tham số thì SME1136 đổi sang "Vay một phần".
  - Kiểm thử báo 13/13.
  - Dấu vết hiện đủ 10 bước và các lời gọi LLM.
- So ảnh với ảnh mẫu ở 390 và 1440; chỗ lệch ghi trong báo cáo cuối.
- Kiểm trace 0 lỗi.

## Không làm

Màn khách (P08, P09).
