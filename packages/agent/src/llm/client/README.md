# client

Gọi `POST {OPENROUTER_BASE_URL}/chat/completions` bằng `fetch`, không SDK.

- Gửi `models: [LLM_MODEL, ...LLM_FALLBACK_MODELS]`; OpenRouter tự chuyển sang model sau khi model trước lỗi. `fallbackUsed` khi `model` trả về khác model chính (bỏ hậu tố `:free`).
- Áp `LLM_TIMEOUT_MS` (AbortSignal), `LLM_TEMPERATURE` (prompt có thể đặt riêng), `LLM_MAX_TOKENS`.
- Cộng `usage.cost` vào một `Budget` ([budget.ts](budget.ts)) dùng chung cho mọi lượt chạy của máy chủ; đạt `LLM_BUDGET_USD` thì không gửi nữa, trả lỗi `BUDGET_EXCEEDED`. Mỗi lời gọi giữ chỗ một khoản ước tính trước khi gửi, nên hai lượt chạy cùng lúc không vượt trần cùng nhau. `createBudget(cap, spentUsd)` nhận chi tiêu đã ghi để tính tiếp sau khi khởi động lại.
- Không có key, hoặc `LLM_MODE=mock`: `mode = 'mock'`, không gọi mạng; việc nào cũng dùng câu mẫu.
- Header chỉ có `Authorization`, `Content-Type` và `X-Title: Biziness`; không gửi thông tin người dùng [ASM §6.4-P4](../../../../../docs/0.%20ASSIGNMENT.md:129). Key không bao giờ vào log hay `LlmCall`.

```ts
const llm = createLlm({ onCall: (call) => store.llmCalls.insert(call) }); // config mặc định đọc .env
```

Vào: `ChatRequest { messages, schema?, tools?, model?, temperature? }`. Ra: `ChatReply` (nội dung hoặc lỗi, kèm token, chi phí, thời gian). Khối thư viện, không có `atom`; chạy thử qua atom của 4 việc. Test: `client.test.ts` với `fetch` giả (gồm hai client chung một Budget gọi cùng lúc).
