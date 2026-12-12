# SKILLS_GUIDE: dùng skill nào, lúc nào

Skill nằm ở `.skills/` (cả team dùng chung, mỗi skill một thư mục có `SKILL.md`, đọc được như tài liệu thường). Agent hỗ trợ slash thì gõ `/tên-skill`; agent khác thì bảo nó đọc `.skills/<tên>/SKILL.md`. Agent tự gọi khi prompt khớp ngữ cảnh (xem `AGENTS.md`).
Mọi output vẫn phải trace về đề `[ASM §…]` ([docs/0. ASSIGNMENT.md](docs/0.%20ASSIGNMENT.md)).

## Skill cứng: luôn dùng

| Slash | Khi nào | Ghi chú |
| --- | --- | --- |
| `/grill-me` | Trước khi chốt plan, thiết kế, rule, tham số | Agent tự chạy khi bạn nói "plan", "thiết kế", "chốt", "quyết định". Bạn không cần nhớ gõ |
| `/grill-with-docs` | Như trên, đồng thời cập nhật glossary và ADR | Dùng khi quyết định cần lưu lại |
| `/wait-what` | Agent giải thích khó hiểu | Nó trình bày lại bằng tiếng Anh đơn giản |

## Theo vai trò

| Vai trò | Việc | Skill / slash |
| --- | --- | --- |
| **PM** | Kế hoạch, business case, rủi ro | `/grill-me`, `prd-writing`, `business-case`, `financial-analysis` (ROI), `roadmap-planning` (nhóm lean-pm), `/research` (nghiên cứu thị trường có ghi ngày `[ASM §Crit-BA]`) |
| **PO** | Backlog, ưu tiên, spec | `/to-spec`, `/to-tickets`, `user-stories` |
| **BA** | BRD, As-Is/To-Be, yêu cầu, thuật ngữ | `/grill-with-docs`, `domain-modeling` (glossary field `pham_vi_tu_van`…), `mermaid-diagrams` (flow, sequence), `/docx` (BRD) `[ASM §8.1]` |
| **Dev** | Code, API, UI, chart | `/tdd` (test theo practice set `[ASM §AppA]`), `openapi-spec-generation` `[ASM §8-D7]`, `frontend-design`, `data-visualization` + `create-viz` (biểu đồ), `explore-data`, `validate-data` (kiểm số liệu), `/diagnosing-bugs`, `/code-review` |
| **Tester** | Chạy 4 tình huống, edge case, an toàn | `webapp-testing` (Playwright, chụp màn hình), `ai-prompt-engineering-safety-review` (guardrail prompt `[ASM §6.4]`) |

## Tài liệu nộp

| Deliverable | Skill |
| --- | --- |
| Slide ≤ 10 `[ASM §8-D1]` | `/pptx` |
| BRD `[ASM §8-D2]` | `/docx` |
| Mô hình ROI low/base/high `[ASM §8.2]` | `/xlsx` |
| Flow, sequence `[ASM §8-D3, §8-D6]` | `mermaid-diagrams` |
| User stories + "không vay" `[ASM §8-D4]` | `user-stories` |
| API spec `[ASM §8-D7]` | `openapi-spec-generation` |
| Prompt doc `[ASM §8-D8]` | `ai-prompt-engineering-safety-review` |
| Video demo `[ASM §8-D11]` | công cụ dựng video bất kỳ (skill remotion chưa có trong repo) |
