# P04 · LLM và guardrail

> **Tóm tắt.** Phần "AI" của Bizziz gồm client OpenRouter (có model dự phòng, trần chi, chế độ mock), 4 việc LLM được phép làm, prompt nằm trong file `.md` có số phiên bản, và guardrail đứng giữa LLM với người dùng. LLM chỉ diễn giải số code đã tính, không tự tính, không đặt ra số [ASM §6.4-P2](../0.%20ASSIGNMENT.md:127), [§6.4-P4](../0.%20ASSIGNMENT.md:129).

Đợt 2, chạy song song với [P03](P03-engine.md). Cần P01 xong. Đọc trước:
- [Luật chung](README.md#luật-chung-mọi-plan-đều-theo)
- [3. AGENT_REQUIREMENT](../3.%20AGENT_REQUIREMENT.md) mục 6 và 7
- [4. DATA_MAPPING](../4.%20DATA_MAPPING.md) mục 10 (trường cần che)
- Tài liệu OpenRouter: https://openrouter.ai/docs
- Skill `.skills/ai-prompt-engineering-safety-review`

Không đụng vào `packages/agent/src/steps/` vì P03 đang làm ở đó.

## Làm gì, trong `packages/agent/src/llm/`

### Khối `client`

- Gọi `POST {OPENROUTER_BASE_URL}/chat/completions` bằng `fetch`, không dùng SDK.
- Truyền `models: [LLM_MODEL, ...LLM_FALLBACK_MODELS]` để OpenRouter tự chuyển sang model dự phòng.
- Áp `LLM_TIMEOUT_MS`, `LLM_TEMPERATURE`, `LLM_MAX_TOKENS`.
- Lấy usage và chi phí trả về. Cộng dồn chi tiêu; vượt `LLM_BUDGET_USD` thì không gọi nữa.
- Không có key, hoặc `LLM_MODE=mock`: trả câu mẫu, không gọi mạng.
- Mỗi lần gọi phát ra một `LlmCall` (contracts) qua callback `onCall`, để P05 ghi vào kho.
- Header gửi đi chỉ có `X-Title: Biziness`. Không gửi thông tin người dùng.

### Khối `guard`

- `mask(text, dict)`: thay tên khách, nhà cung cấp, mã số thuế bằng mã KH-01, NCC-01… trước khi gửi đi và trước khi ghi log.
- `checkNumbers(text, allowed)`: mọi con số trong câu LLM viết phải nằm trong tập số đã tính, so theo `display` và theo giá trị đã chuẩn hóa.
- `checkBanned(text)`: chặn "phê duyệt", "được vay", "chắc chắn được vay", "đã duyệt khoản vay", "giải ngân", "ký hợp đồng" và các biến thể.
- Trả về `GuardVerdict`. Trượt thì dùng câu mẫu do code soạn, và ghi lý do trượt.

### 4 khối việc, mỗi việc một prompt

Cả 4 việc đều nhận đầu vào đã che tên và trả JSON theo schema (`response_format`).

| Khối | Prompt | Vào | Ra | Trace |
| --- | --- | --- | --- | --- |
| `explainHealth` | `prompts/explain-health.md` | Kết quả bước 2, 3 | Tiêu đề và 2–4 câu dễ hiểu: thiếu từ tuần nào, bao nhiêu, vì sao | [ASM §2-Q1](../0.%20ASSIGNMENT.md:40), [§2-Q2](../0.%20ASSIGNMENT.md:41) |
| `draftDossier` | `prompts/draft-dossier.md` | Kết quả bước 7–9 | Lý do, rủi ro, lợi ích, bản nháp ghi chú cho chuyên viên | [ASM §6.2-Recommend](../0.%20ASSIGNMENT.md:116) |
| `ask` | `prompts/ask.md` | Câu hỏi và công cụ chỉ đọc: `getHealth`, `getDossier`, `explainNumber` | Câu trả lời kèm id các con số đã dùng | [ASM §2-Q3](../0.%20ASSIGNMENT.md:42) |
| `classifyFlag` | `prompts/classify-flag.md` | Ghi chú tự do của kế toán | Nhóm (`so_lieu_sai`, `thieu_du_lieu`, `khac`) và tóm tắt một câu | [ASM §6.4-P1](../0.%20ASSIGNMENT.md:126) |

Riêng với việc `ask`:
- Công cụ chỉ đọc kết quả đã tính, không đổi được gì.
- Khách hỏi trước khi chuyên viên duyệt thì `getDossier` trả `AWAITING_RM`, và câu trả lời phải nói đang chờ chuyên viên xem lại.
- Câu ngoài phạm vi vốn lưu động thì từ chối lịch sự.

Mỗi file prompt có:
- phần đầu ghi `id`, `version`, `model`, `temperature`;
- system prompt;
- 1–2 ví dụ lấy từ 4 tình huống;
- các ca biên phải xử lý.

Code đọc prompt từ chính file này: sửa file là đổi hành vi, không phải sửa code.

### Script `pnpm llm:eval`

- Chạy cùng một bộ câu hỏi tiếng Việt của 4 tình huống qua từng model trong `.env`.
- In bảng so sánh: thời gian, chi phí, tỷ lệ qua guardrail, và câu trả lời mẫu.
- Không có key thì báo rõ rồi dừng.

## Xong khi

- Test ở chế độ mock (không gọi mạng):
  - `mask` che đủ các trường trong DATA_MAPPING mục 10.
  - `checkNumbers` bắt được số bịa.
  - `checkBanned` bắt được từ cấm, kể cả khi viết hoa hoặc không dấu.
  - Từng việc trả câu mẫu khi guardrail trượt.
  - Vượt trần chi thì dừng gọi.
  - `ask` trả `AWAITING_RM` trước khi chuyên viên duyệt.
- Test client bằng `fetch` giả: model chính lỗi thì sang model dự phòng; hết giờ thì dùng câu mẫu.
- `pnpm atom explainHealth --case SME0009` chạy được ở chế độ mock.
- Kiểm trace 0 lỗi.

## Không làm

Gọi LLM để tính số. Ghi kho dữ liệu (P05). Màn hình chat (P09).
