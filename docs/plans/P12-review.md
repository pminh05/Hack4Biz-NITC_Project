# P12 · Review và an toàn

> **Tóm tắt.** Đọc lại toàn bộ code với con mắt mới, theo 3 trục: đúng hợp đồng và đúng đề, an toàn của agent, và độ gọn của code. Kết quả là một danh sách lỗi xếp theo mức độ, để Claude sửa.

Đợt 6, chạy song song với [P11](P11-e2e.md). Cần P01–P10 xong. Đọc trước:
- [Luật chung](README.md#luật-chung-mọi-plan-đều-theo)
- Skill `.skills/code-review`
- Skill `.skills/ai-prompt-engineering-safety-review`
- Skill `.skills/codebase-design`

## Làm gì

1. **Đúng đề và hợp đồng.**
   - Mỗi khối làm đúng plan của nó.
   - Đầu vào, đầu ra khớp zod.
   - Thâm hụt thực tế B(k) tách khỏi mức nên giữ [ASM §6.2-Forecast](../0.%20ASSIGNMENT.md:114).
   - Hồ sơ thị trường kèm phương án VPBank [§6.3](../0.%20ASSIGNMENT.md:118).
   - Hồ sơ VPBank chỉ dùng sản phẩm VPBank [§5.1](../0.%20ASSIGNMENT.md:81).
   - 10 điều kiện Phụ lục A áp dụng nguyên văn [§AppA](../0.%20ASSIGNMENT.md:199).
2. **5 bảo vệ.** Tìm mọi đường có thể làm thủng [ASM §6.4](../0.%20ASSIGNMENT.md:122):
   - có đường nào khách thấy khuyến nghị trước khi chuyên viên duyệt;
   - có chữ nào ngụ ý đã duyệt vay;
   - có endpoint nào đọc dữ liệu khi chưa đồng ý;
   - có tên thật nào lọt vào prompt hoặc log (kiểm cả log thật khi chạy);
   - có con số nào không có nguồn.
3. **An toàn prompt.** Soát 4 file trong `packages/agent/prompts/`:
   - chống bị chèn lệnh qua ghi chú của kế toán hoặc câu hỏi chat;
   - không cho LLM tự tính số;
   - guardrail bắt được số bịa và từ cấm;
   - câu mẫu dự phòng đúng giọng.
4. **Tách dữ liệu theo hồ sơ.** Truy mọi câu SQL và mọi lời gọi LLM; không chỗ nào trộn dữ liệu hai hồ sơ [ASM §Crit-Penalty](../0.%20ASSIGNMENT.md:193).
5. **Độ gọn.**
   - File quá 200 dòng.
   - Code trùng lặp.
   - Lớp trừu tượng thừa.
   - Thư viện không cần.
   - Code chết.
   - Chỗ làm người đọc phải đoán.

## Ra gì

File `docs/plans/P12-review-report.md`:
- danh sách lỗi xếp theo mức độ;
- mỗi lỗi có file và dòng, kịch bản gây lỗi cụ thể, và cách sửa đề xuất;
- mang mã trace dạng link;
- kiểm trace 0 lỗi.

## Không làm

Tự sửa code. Claude sửa theo báo cáo, rồi chạy lại P11.
