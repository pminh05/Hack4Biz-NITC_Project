# P07 · API

> **Tóm tắt.** Fastify `/api/v1` mở orchestrator ra HTTP. Gồm 13 endpoint của Contract, cộng 3 endpoint phục vụ demo. Server kiểm vai, kiểm đồng ý, chỉ cho đọc đúng hồ sơ trên đường dẫn, trả mã lỗi chuẩn và ghi nhật ký mọi thao tác. Không có endpoint vay, giải ngân hay ký [ASM §6.4-P2](../0.%20ASSIGNMENT.md:127).

Đợt 4, chạy trước [P08](P08-customer-onboarding.md). Cần P05 xong. Đọc trước:
- [Luật chung](README.md#luật-chung-mọi-plan-đều-theo)
- [Contract](../../ref/prototype/canvas/Contract.dc.html)
- Skill `.skills/openapi-spec-generation`: chỉ dùng để sinh file spec từ zod, không viết tài liệu

## Làm gì, trong `apps/api`

1. **Server.**
   - Fastify, cổng `API_PORT`.
   - Kiểm đầu vào và đầu ra bằng zod của `@biz/contracts`.
   - Log bằng logger có sẵn của Fastify, đã che tên.
2. **Vai.**
   - Đọc header `X-Role`.
   - Bảng quyền: endpoint nào vai nào được gọi, đúng cột "Vai" trong Contract. Sai vai thì báo 403.
3. **Endpoint.** Mỗi route một file ngắn, chỉ gọi orchestrator.

| Method | Đường dẫn | Ghi chú |
| --- | --- | --- |
| POST | `/cases/{id}/consent` | [ASM §6.4-P3](../0.%20ASSIGNMENT.md:128) |
| GET | `/cases/{id}/snapshot` | Số liệu cho kế toán kiểm |
| POST | `/cases/{id}/flags` | |
| POST | `/cases/{id}/runs` | `submitDate` không bắt buộc |
| GET | `/runs/{runId}` | 10 bước, bước đang chạy |
| GET | `/cases/{id}/health` | |
| GET | `/cases/{id}/dossier` | Khách gọi khi chưa duyệt thì báo 423 `AWAITING_RM` [ASM §6.4-P1](../0.%20ASSIGNMENT.md:126) |
| POST | `/cases/{id}/review` | `approve` hoặc `return` kèm `reason` |
| PATCH | `/cases/{id}/note` | |
| POST | `/cases/{id}/ask` | LLM lỗi thì vẫn trả câu mẫu, kèm `fallback: true` |
| GET, PUT | `/params` | PUT trả về tác động lên 7 hồ sơ mẫu |
| GET | `/audit` | |
| GET | `/selftest` | |
| GET | `/cases` | Thêm mới: hàng đợi của chuyên viên, danh sách hồ sơ mẫu |
| GET | `/runs/{runId}/trace` | Thêm mới: dấu vết agent cho màn Vận hành |
| POST | `/demo/reset` | Thêm mới: xóa trạng thái của một hồ sơ hoặc tất cả, cho thanh demo |

4. **Lỗi.**
   - Mọi lỗi đều có dạng `{ error: { code, message, trace_id } }`.
   - 5 mã lỗi theo Contract: `CONSENT_REQUIRED` 403, `AWAITING_RM` 423, `INVALID_STATE` 409, `REASON_REQUIRED` 422, `LLM_UNAVAILABLE` 502.
5. **Nhật ký.** Thao tác nào làm đổi trạng thái cũng ghi `audit`: ai, vai, hồ sơ, việc, lúc nào.
6. **Spec.** Sinh `apps/api/openapi.json` từ zod bằng một script nhỏ. Đây là nguyên liệu để người dùng viết D7 sau này.

## Xong khi

- Test bằng `fastify.inject`:
  - đi trọn SME0009 theo đúng thứ tự các vai;
  - mỗi mã lỗi có ít nhất một test;
  - khách gọi `/dossier` trước khi duyệt thì nhận 423;
  - dùng hồ sơ A đọc dữ liệu hồ sơ B thì bị chặn;
  - sai vai thì nhận 403;
  - không có route nào chứa chữ `disburse`, `sign`, `loan/approve`.
- `pnpm dev` chạy API và gọi được `GET /api/v1/cases`.
- Kiểm trace 0 lỗi.

## Không làm

Đăng nhập thật (đã chốt dùng thanh demo). Deploy.
