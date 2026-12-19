# llm: phần "AI" của Bizziz

LLM chỉ diễn giải con số code đã tính, không tự tính, không đặt ra số, không ngụ ý khoản vay được duyệt [ASM §Crit-SD](../../../../docs/0.%20ASSIGNMENT.md:189), [§6.4-P2](../../../../docs/0.%20ASSIGNMENT.md:127), [§6.4-P5](../../../../docs/0.%20ASSIGNMENT.md:130).

| Khối | Làm gì |
| --- | --- |
| [client](client/README.md) | Gọi OpenRouter bằng `fetch`, model dự phòng, trần chi, chế độ mock |
| [guard](guard/README.md) | Che tên, kiểm số, kiểm từ cấm và mã nội bộ |
| [explain-health](explain-health/README.md) | Giải thích dòng tiền sau bước 3 |
| [draft-dossier](draft-dossier/README.md) | Bản nháp lời tư vấn sau bước 9 |
| [ask](ask/README.md) | Trả lời câu hỏi của khách bằng công cụ chỉ đọc |
| [classify-flag](classify-flag/README.md) | Phân loại ghi chú của kế toán |

Mỗi việc chạy qua `runJob` ([job.ts](job.ts)): đọc prompt → che tên đầu vào → gọi LLM với JSON schema → kiểm zod → guard. Chế độ mock, lỗi, hết giờ, vượt trần, JSON sai hay guard trượt đều trả câu mẫu do code soạn từ cùng bộ số ([facts.ts](facts.ts)). Mỗi lần chạy phát đúng một `LlmCall` qua `onCall`.

## Prompt

File ở [packages/agent/prompts/](../../prompts/explain-health.md), đọc lại ở mỗi lần gọi: sửa file là đổi hành vi [ASM §8-D8](../../../../docs/0.%20ASSIGNMENT.md:156). Phần đầu có `id`, `version`, `model` (`default` = chuỗi model trong `.env`), `temperature`. Khối `<!-- -->` (trace) bị bỏ trước khi gửi. `version` đi vào `LlmCall.promptVersion`. `prompts/<id>.md` là bản tiếng Anh (mặc định); `prompts/vi/<id>.md` là bản tiếng Việt, dùng khi `APP_LANG=vi`.

## Lệnh

```sh
LLM_MODE=mock pnpm atom explainHealth --case SME0009
pnpm llm:eval --cases SME0009 --jobs explainHealth,ask   # cần OPENROUTER_API_KEY, so sánh các model trong .env
```

Khi P03 xong, P05 truyền `Evaluation` của `src/steps` vào các việc; [prototype.ts](prototype.ts) chỉ phục vụ atom, test và `llm:eval`.
