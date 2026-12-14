# P08 · Màn khách 1: vào app, Tổng quan, Dòng tiền

> **Tóm tắt.** Sáu màn đầu của app chủ doanh nghiệp: Chào mừng → Kết nối dữ liệu → Kiểm số liệu → Bizziz đang phân tích → Tổng quan → Dòng tiền. Màn nào cũng chạy trên dữ liệu thật qua API, giống prototype đã chốt cả ở bản điện thoại lẫn bản web.

Đợt 4, chạy sau [P07](P07-api.md). Cần P06 và P07 xong. Đọc trước:
- [Luật chung](README.md#luật-chung-mọi-plan-đều-theo)
- Khối `kh` trong [main_logic.js](../../ref/prototype/main_logic.js): logic và chữ
- [kh_screens.html](../../ref/prototype/kh_screens.html): bố cục
- Ảnh từng màn ở 1440 và 390 trong [screens/](../../ref/prototype/screens/gallery.html)
- Skill `.skills/frontend-design`

## Làm gì, trong `apps/web/src/screens/customer/`

| Màn | Ảnh mẫu | Gọi API | Việc chính | Trace |
| --- | --- | --- | --- | --- |
| Chào mừng | [KH-Welcome](../../ref/prototype/screens/KH-Welcome.html) | — | 3 lợi ích, một nút chính, Bizziz `idle` | [ASM §6.1](../0.%20ASSIGNMENT.md:105) |
| Kết nối dữ liệu | [KH-Connect](../../ref/prototype/screens/KH-Connect.html) | `POST /consent` | Công tắc cho từng nguồn, nhãn "Chỉ đọc", nút bị khóa đến khi bật đồng ý tra CIC | [ASM §6.4-P3](../0.%20ASSIGNMENT.md:128) |
| Kiểm số liệu | [KH-Check](../../ref/prototype/screens/KH-Check.html) | `GET /snapshot`, `POST /flags`, `POST /runs` | Số liệu kèm nguồn, ô báo số sai | [ASM §6.2-Analyze](../0.%20ASSIGNMENT.md:113) |
| Đang phân tích | [KH-Analyzing](../../ref/prototype/screens/KH-Analyzing.html) | `GET /runs/{id}` (hỏi lại định kỳ) | 5 nhóm bước tiến dần, Bizziz `working`, xong thì sang Tổng quan | [ASM §6.2](../0.%20ASSIGNMENT.md:109) |
| Tổng quan | [KH-Home](../../ref/prototype/screens/KH-Home.html) | `GET /health` | Thẻ cảnh báo "có thể thiếu X từ tuần dd/mm", việc cần làm, tiến trình 5 bước, giấy tờ đã có | [ASM §2-Q1](../0.%20ASSIGNMENT.md:40) |
| Dòng tiền | [KH-Cash](../../ref/prototype/screens/KH-Cash.html) | `GET /health` | Biểu đồ 26 tuần; mức nên giữ tách khỏi thâm hụt thực tế; danh sách tuần dưới mức nên giữ, có "Xem thêm"; lời diễn giải của Bizziz | [ASM §6.2-Forecast](../0.%20ASSIGNMENT.md:114), [§2-Q2](../0.%20ASSIGNMENT.md:41) |

Luật riêng:
- **Chữ dễ hiểu.**
  - Dùng "tuần dd/mm" thay cho T4, "mức nên giữ" thay cho buffer, số tiền dạng ngắn ("5,31 tỷ").
  - Không hiện mã SME, mã § nào.
  - Chép đúng các hàm `plainNum`, `plainNL`, `wkRange` của prototype sang `src/lib/plain.ts`.
- **Số có nguồn.** Mọi con số dùng `<Num>`.
- **Bỏ trước kiểm sau.** Kế toán báo số sai thì luồng vẫn chạy tiếp, ghi chú đi kèm hồ sơ tới chuyên viên.
- **Khóa trước đồng ý.** Chưa đồng ý thì các tab sau hiện khóa, bấm vào thì nhắc quay lại bước kết nối.

## Xong khi

- Đi trọn từ Chào mừng tới Dòng tiền với SME0009 và SME0007 trên dữ liệu thật, ở cả 390 và 1440.
- So ảnh chụp từng màn với ảnh mẫu: bố cục, chữ, thứ tự khớp. Chỗ lệch và lý do ghi trong báo cáo cuối.
- Test component cho các trạng thái: chưa đồng ý, đang chạy, không thiếu tiền (SME0119), lỗi máy chủ.
- Quét chữ trên 6 màn không thấy: SME, T + số, §, "phê duyệt", "được vay", "giải ngân".
- Kiểm trace 0 lỗi.

## Không làm

Phương án, Giấy tờ, Hỏi Bizziz (P09). Console (P10).
