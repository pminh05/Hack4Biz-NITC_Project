# P02 · Mascot Bizziz

> **Tóm tắt.** Gói `@biz/mascot`: Bizziz là một chiếc ví có mắt, dựng bằng thư viện `open-bot-avatar` (MIT, không phụ thuộc thư viện khác). Gói gồm hình ví đã qua kiểm, component React, và bảng đổi trạng thái agent sang dáng của Bizziz.

Đợt 1, chạy song song với [P01](P01-foundation.md). Đọc trước: [Luật chung](README.md#luật-chung-mọi-plan-đều-theo).

## Làm gì

1. **Chép skill `generate-avatar`** từ https://github.com/DominikScholz/open-bot-avatar (thư mục `skills/generate-avatar`, MIT) vào `.skills/generate-avatar/`. Giữ nguyên file `LICENSE` hoặc dòng ghi nguồn. Đọc hết các file trước khi chép. Không chạy script nào của repo đó ngoài phần kiểm hình.
2. **Vẽ hình ví** theo skill vừa chép và theo [hợp đồng hình](https://github.com/DominikScholz/open-bot-avatar/blob/main/docs/avatar-contract.md):
   - viewBox 100 × 100, một path, hai mắt nằm gọn trong thân;
   - nhận ra là chiếc ví ngay cả ở cỡ 32 px;
   - phải qua `validateAvatar`, và đạt mức `--strict` nếu làm được.

   Lưu thành `packages/mascot/src/bizziz.json`.
3. **Component React** `<Bizziz state mood size />`, theo mẫu React trong README của thư viện:
   - màu thân lấy token màu chính của Vona ([tokens.json](../../ref/prototype/vona/tokens.json)) qua biến CSS, không viết mã màu cứng;
   - chất liệu `flat`;
   - `reducedMotion: "system"`;
   - có `label` "Bizziz".
4. **Bảng trạng thái** `stateFor(event)`, đã duyệt ở vòng grill:

| Lúc nào | state | mood |
| --- | --- | --- |
| Chào mừng, Tổng quan | `idle` | `happy` nếu không thiếu tiền, còn lại `neutral` |
| Đang chạy 10 bước | `working` | `neutral` |
| Chờ LLM trả lời trong chat | `thinking` | `neutral` |
| Chờ chuyên viên duyệt | `waiting` | `neutral` |
| Chuyên viên đã duyệt | `done` | `happy` |
| Lỗi, guardrail chặn, thiếu đồng ý | `blocked` | `neutral` |

5. **Trang xem thử** `packages/mascot/preview.html`, chạy bằng Vite: hiện Bizziz ở 6 trạng thái, cỡ 32, 64 và 128 px.

## Xong khi

- Test: `bizziz.json` qua `validateAvatar`; `stateFor` trả đúng bảng trên cho cả 6 sự kiện.
- Ảnh chụp trang xem thử ở 6 trạng thái, để trong báo cáo cuối.
- Nhìn ra chiếc ví mà không cần chú thích. Nếu chưa đạt, ghi rõ trong báo cáo cuối.
- Gói không phụ thuộc gì ngoài `open-bot-avatar`, và `react` ở dạng peer dependency.

## Không làm

Gắn Bizziz vào các màn: việc đó thuộc [P06](P06-web-foundation.md), [P08](P08-customer-onboarding.md), [P09](P09-customer-plan.md).
