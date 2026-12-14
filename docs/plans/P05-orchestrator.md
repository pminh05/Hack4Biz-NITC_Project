# P05 · Orchestrator và kho

> **Tóm tắt.** Bộ điều phối chạy đủ 10 bước theo đúng thứ tự: đồng ý → engine bước 2–9 → LLM diễn giải → chuyên viên duyệt. Nó ghi dấu vết từng bước, chụp lại kết quả mỗi lượt chạy, giữ trạng thái duyệt, và lưu mọi thứ vào `app.sqlite`. Đây là phần "agent" nhìn từ ngoài vào.

Đợt 3, chạy song song với [P06](P06-web-foundation.md). Cần P03 và P04 xong. Đọc trước:
- [Luật chung](README.md#luật-chung-mọi-plan-đều-theo)
- [3. AGENT_REQUIREMENT](../3.%20AGENT_REQUIREMENT.md) mục 2 và 4
- Bảng kho trong [Contract](../../ref/prototype/canvas/Contract.dc.html)
- Danh sách 13 bài kiểm trong [main_logic.js](../../ref/prototype/main_logic.js) (tìm `tests`)

## Làm gì, trong `packages/agent/src/orchestrator/`

### Khối `store`

`node:sqlite`, file theo `APP_DB_PATH`. Tạo bảng nếu chưa có:
- 7 bảng theo Contract: `case_state`, `runs`, `reviews`, `edits`, `flags`, `audit`, `params`;
- thêm `llm_calls` và `step_traces`.

Hai luật cứng:
- `audit` chỉ được ghi thêm.
- Một lượt chạy đã duyệt thì không đổi nữa. Đổi tham số sau đó không làm thay đổi bản đã duyệt.

Mỗi hàm chỉ nhận một `caseId` [ASM §Crit-Penalty](../0.%20ASSIGNMENT.md:193).

### Khối `consent`

Bước 1:
- Ghi thời điểm và phạm vi đồng ý (`cic`, `acct`, `inv`).
- Chưa có đồng ý thì mọi thao tác đọc dữ liệu báo `CONSENT_REQUIRED`.
- Đồng ý lần hai báo 409.

[ASM §6.4-P3](../0.%20ASSIGNMENT.md:128)

### Khối `run`

Chạy bước 2–9 bằng engine của P03:
- Mỗi bước ghi một `StepTrace`: thời gian, tóm tắt vào, ra, trạng thái.
- Sau bước 3 gọi `explainHealth`; sau bước 9 gọi `draftDossier`. Mỗi lần gọi LLM ghi một `LlmCall`.
- Đang chạy mà gọi lần nữa thì báo 409.
- Xong thì hồ sơ sang `pending` (chờ chuyên viên duyệt).

Khi chạy demo, các bước có độ trễ nhỏ chỉnh được, để màn "Đang phân tích" thấy rõ từng bước.

### Khối `review`

Bước 10, máy trạng thái:

```text
pending → approved
        → returned (bắt buộc lý do) → chạy lại → pending
```

- Ghi chú của chuyên viên lưu vào `edits`: trước, sau, ai, lúc nào.
- Chuyên viên không sửa số; muốn đổi số thì trả lại để Bizziz chạy lại.
- Chưa duyệt thì `getDossier(role='owner')` báo `AWAITING_RM`.

[ASM §6.4-P1](../0.%20ASSIGNMENT.md:126), [§AppC-S6](../0.%20ASSIGNMENT.md:258)

### Khối `flag`

Kế toán báo số cần kiểm:
- lưu nguyên văn;
- gọi `classifyFlag`;
- gửi kèm hồ sơ tới chuyên viên;
- không chặn luồng.

### Khối `params`

- Đọc và ghi tham số, có lịch sử thay đổi.
- Giá trị ngoài dải cho phép báo 422.
- `impact(params)` trả loại khuyến nghị của 7 hồ sơ mẫu trước và sau khi đổi, cho màn Tham số.

### Khối `selftest`

Chạy lại 13 bài kiểm của prototype:
- 50/50, 684/684;
- 4 tình huống ra đúng loại khuyến nghị;
- khóa P1;
- từ cấm;
- che tên;
- tách dữ liệu theo hồ sơ.

Trả `{ id, label, pass, detail }` cho từng bài.

### Hàm `caseView(caseId, role)`

Gom tất cả dữ liệu một màn cần: trạng thái, sức khỏe, hồ sơ tư vấn (nếu vai được xem), dấu vết. API (P07) chỉ việc trả ra.

## Xong khi

- Test tích hợp trên `app.sqlite` tạm:
  - SME0009 đi trọn: đồng ý → chạy → chờ duyệt → duyệt → khách xem được hồ sơ tư vấn.
  - Trả lại không có lý do thì báo lỗi.
  - Trả lại có lý do thì chạy lại và sinh lượt chạy mới.
  - Bản đã duyệt không đổi sau khi đổi tham số.
  - Chưa đồng ý thì không đọc được dữ liệu.
  - Hồ sơ A không đọc được dữ liệu của hồ sơ B.
- `selftest` báo 13/13 đạt ở chế độ LLM mock.
- `pnpm atom run --case SME1136` in ra dấu vết đủ 10 bước.
- Kiểm trace 0 lỗi.

## Không làm

HTTP (P07), giao diện.
