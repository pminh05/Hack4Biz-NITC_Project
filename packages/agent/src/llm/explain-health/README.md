# explainHealth

Sau bước 2–3: tiêu đề và 2–4 câu dễ hiểu, có thiếu tiền không, từ tuần nào, bao nhiêu, bao lâu, vì sao [ASM §2-Q1](../../../../../docs/0.%20ASSIGNMENT.md:40), [§2-Q2](../../../../../docs/0.%20ASSIGNMENT.md:41). Không khuyên vay: phần đó chờ chuyên viên [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126).

- Prompt: [explain-health.md](../../../prompts/explain-health.md)
- Vào: `HealthInput = Pick<Evaluation, 'cf' | 'an' | 'causes' | 'P'>`, và `JobContext { llm, caseId, dict? }`.
- Ra: `{ output: HealthExplanation, call: LlmCall }`.
- LLM chỉ thấy `id`, `label`, `display` của các số trong `healthFacts`; thâm hụt thật và mức nên giữ là hai số riêng [ASM §6.2-Forecast](../../../../../docs/0.%20ASSIGNMENT.md:114).
- Câu có chữ "vay" hay "lãi suất" (`talksLoan`) là lời tư vấn: dùng câu mẫu, vì chủ đọc phần này trước khi chuyên viên duyệt.
- Câu mẫu: `healthTemplate`, theo giọng prototype (cảnh báo và câu q1–q3); tuần sát đáy chỉ nói số, không nói vay hay không.

```sh
LLM_MODE=mock pnpm atom explainHealth --case SME0009
```
