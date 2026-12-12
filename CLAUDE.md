# CLAUDE.md: Vona · Hack4Biz Round 2, Topic 1 (VPBank)

Đề bài là nguồn sự thật cho mọi việc trong repo này. Toàn văn đề được nạp tại đây:

@docs/0.\ ASSIGNMENT.md

Khi toàn văn đề chưa có trong context, đọc `docs/0. ASSIGNMENT.md` trước khi làm bất cứ việc gì.

## Trace mọi việc về đề

Mỗi hành động và mỗi output đều **trace** về đề bằng mã `[ASM §…]` (bảng mã ở đầu file đề):

- **Kế hoạch, trả lời trong chat:** mỗi bước ghi mã nó phục vụ, ví dụ "Tính B(k) theo tuần `[ASM §AppA-RefCash]`".
- **Code:** comment mã ngay chỗ hiện thực rule, ví dụ `# [ASM §AppA-9] no matching funding source`.
- **Tài liệu (BRD, README, slides, prompt doc):** mỗi yêu cầu, tham số, kết luận ghi mã nguồn của nó.
- **Commit, PR:** dòng cuối `Refs: ASM §6.2-Forecast, §AppA-RefCash`.

Một việc chỉ xong khi mọi output của nó mang mã. Việc không trace được về mục nào của đề là dấu hiệu lệch hướng: dừng lại, nói rõ cho người dùng và hỏi trước khi làm tiếp.

## Tự gọi skill theo ngữ cảnh

Người dùng hay quên gõ slash. Nhận ra ngữ cảnh thì gọi skill luôn bằng Skill tool, nói một dòng đã gọi gì. Danh sách skill và vai trò: `SKILLS_GUIDE.md`.

| Ngữ cảnh trong prompt | Gọi |
| --- | --- |
| Plan, thiết kế, chốt rule/tham số/phương án, "nên làm sao" | `grilling` (tương đương `/grill-me`) trước khi làm |
| Quyết định cần lưu lại, thuật ngữ mới | `grilling` + `domain-modeling` (tương đương `/grill-with-docs`) |
| Người dùng không hiểu, "nói lại" | trình bày lại bằng tiếng Anh đơn giản, dùng thuật ngữ trong glossary (tương đương `/wait-what`) |
| Viết logic eligibility, cash position | `tdd`, kiểm theo practice set |
| Bug, lỗi, sai số | `diagnosing-bugs` |
| User story, acceptance criteria | `user-stories` |
| Sơ đồ flow, sequence | `mermaid-diagrams` |
| API spec | `openapi-spec-generation` |
| Prompt của agent | `ai-prompt-engineering-safety-review` |
| UI, màn hình | `frontend-design` |
| Biểu đồ | `data-visualization`, `create-viz` |
| Khám phá và kiểm dữ liệu CSV | `explore-data`, `validate-data` |
| Chạy thử app, 4 tình huống | `webapp-testing` |

Skill chỉ gọi được bằng slash (`/to-spec`, `/to-tickets`, `/handoff`…): nhắc người dùng gõ slash đó khi ngữ cảnh khớp.

## Đích đến

- MVP trả lời 5 câu hỏi `[ASM §2-Q1…Q5]` cho hành trình vốn lưu động, chủ yếu bước 2–5 `[ASM §AppC]`. Phạm vi gọn, tập trung; một nền tảng quản lý tài chính toàn diện là ngoài đề `[ASM §2]`.
- 4 tình huống SME0009, SME1091, SME0007 + 1 tự chọn chạy end-to-end trong MVP, README và video `[ASM §7]`.
- 11 deliverables, hạn 23:59 ngày 23/12/2026 `[ASM §8, §9]`.

## Ràng buộc cứng

- Thứ tự nguồn: clarifications log > đề > gói dữ liệu. Chỗ mơ hồ: ghi giả định nhất quán, gắn nhãn `ASSUMPTION`, đề xuất hỏi kênh Q&A `[ASM §9]`.
- 10 điều kiện Phụ lục A áp dụng nguyên văn; muốn nới thì gắn nhãn "business assumption" hoặc "hypothetical product proposal" `[ASM §5.2, §AppA]`.
- Phạm vi theo `pham_vi_tu_van`: market case là cố vấn trung lập trên catalogue thị trường và kèm phương án VPBank; VPBank case chỉ dùng sản phẩm VPBank `[ASM §5.1, §6.3]`.
- Thâm hụt thực tế B(k) hiển thị tách khỏi buffer của team `[ASM §6.2-Forecast, §AppA-RefCash]`.
- Mọi luồng có đủ 5 bảo vệ: RM duyệt trước khi tới khách, consent CIC, che dữ liệu cá nhân, con số truy được nguồn, và output chỉ là tư vấn: không ngụ ý khoản vay được duyệt, không giải ngân, giao dịch hay ký `[ASM §6.4]`.
- Dữ liệu mỗi khách tách biệt theo case `[ASM §Crit-Penalty]`.
- Prompt Engineering Document luôn khớp code agent `[ASM §8-D8]`.

## Bản đồ repo

- Gói dữ liệu: `H4B S1_Round 2_Topic 1_dataset/ai-working-capital-financing/`. Đường dẫn `docs/…`, `samples/…` trong đề tính từ thư mục này. `practice_set/` theo đúng 10 điều kiện Phụ lục A, dùng để kiểm logic.
- Quyết định của team: `docs/1. Kickoff Vona.md`. Quyết định team nằm trong khung đề; khi mâu thuẫn, đề thắng.
