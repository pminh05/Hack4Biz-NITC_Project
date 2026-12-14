# ask

Khách hỏi bằng lời của mình, Bizziz trả lời từ kết quả code đã tính, kèm `id` các con số đã dùng [ASM §2-Q3](../../../../../docs/0.%20ASSIGNMENT.md:42).

- Prompt: [ask.md](../../../prompts/ask.md)
- Vào: `AskInput { question, status: CaseStatus, ev: DossierInput }`, và `JobContext`.
- Ra: `{ output: AskAnswer, call: LlmCall, awaitingRm }`; code thêm câu "Đây là tư vấn, chưa phải quyết định cấp tín dụng." vào cuối câu trả lời.
- Công cụ chỉ đọc ([tools.ts](tools.ts)): `getHealth`, `getDossier`, `explainNumber`. Chưa duyệt thì `getDossier` trả `AWAITING_RM`, và câu trả lời phải nói đang chờ chuyên viên xem lại, nếu không guard trượt [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126).
- Câu hỏi về công ty mà model trả lời không gọi công cụ nào bị coi là đoán: dùng câu mẫu.
- Chưa duyệt mà câu trả lời nhắc tới khuyến nghị (nên vay, chưa nên vay, lãi suất, mã hoặc tên sản phẩm, số tiền cần kèm chữ vay) và không nói đang chờ chuyên viên: dùng câu mẫu, dù model đã gọi công cụ nào [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126).
- Câu hỏi là dữ liệu không tin cậy: che tên, cắt 500 ký tự, gửi dạng JSON; câu ngoài phạm vi vốn lưu động được từ chối lịch sự [ASM §6.4-P4](../../../../../docs/0.%20ASSIGNMENT.md:129).
- Câu mẫu ([template.ts](template.ts)): chọn ý q1–q6 theo từ khóa, giọng như prototype.

```sh
LLM_MODE=mock ASK_STATUS=approved ASK_QUESTION="Vì sao chọn phương án này?" pnpm atom ask --case SME0009
```
