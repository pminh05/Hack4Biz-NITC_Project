# draftDossier

Sau bước 7–9: lý do, rủi ro, lợi ích và bản nháp ghi chú cho chuyên viên [ASM §6.2-Recommend](../../../../../docs/0.%20ASSIGNMENT.md:116). Loại khuyến nghị, sản phẩm và mọi con số do code chọn; chuyên viên duyệt trước khi khách thấy [ASM §6.4-P1](../../../../../docs/0.%20ASSIGNMENT.md:126). Hồ sơ thị trường có phương án VPBank gần nhất trong ghi chú [ASM §6.3](../../../../../docs/0.%20ASSIGNMENT.md:118).

- Prompt: [draft-dossier.md](../../../prompts/draft-dossier.md)
- Vào: `DossierInput` (phần của `Evaluation`: `cf`, `an`, `causes`, `P`, `type`, `top`, `feasible`, `eligible`, `gate`, `vpb`, `nonLoan`, `docs`, `conditional`, `remaining`), và `JobContext`.
- Ra: `{ output: DossierDraft, call: LlmCall }`; code thêm câu "Đây là tư vấn, chưa phải quyết định cấp tín dụng." vào cuối `rationale` [ASM §6.4-P2](../../../../../docs/0.%20ASSIGNMENT.md:127).
- Câu mẫu: `dossierTemplate`, chuyển từ lý do, rủi ro, lợi ích của prototype. Hạn nộp và ngày tiền về là hai câu riêng: "Nộp trước {hạn} thì tiền về kịp khoản chi {ngày chi}." và "Nếu nộp ngay ngày đánh giá {ngày} (hoặc ngày nộp đã nhập), tiền về khoảng {ngày}." Ngày bắt đầu đếm là fact `from`.

```sh
LLM_MODE=mock pnpm atom draftDossier --case SME1136
```
