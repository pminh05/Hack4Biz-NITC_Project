# classifyFlag

Kế toán báo số cần kiểm bằng lời tự do; chuyên viên nhận nhóm (`so_lieu_sai`, `thieu_du_lieu`, `khac`) và tóm tắt một câu, cạnh ghi chú nguyên văn [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126).

- Prompt: [classify-flag.md](../../../prompts/classify-flag.md)
- Vào: `note: string` (cắt 2000 ký tự, che tên trước khi gửi [ASM §6.4-P4](../../../../../docs/0.%20ASSIGNMENT.md:129)), và `JobContext`.
- Ra: `{ output: FlagClass, call: LlmCall }`.
- Chỉ chuyên viên đọc, nên không kiểm từ cấm; số trong tóm tắt phải có trong ghi chú [ASM §6.4-P5](../../../../../docs/0.%20ASSIGNMENT.md:130).
- Câu mẫu: `flagTemplate`, phân loại theo từ khóa và lấy câu đầu của ghi chú.

```sh
LLM_MODE=mock FLAG_NOTE="Chưa có sao kê tháng 11" pnpm atom classifyFlag --case SME1136
```
