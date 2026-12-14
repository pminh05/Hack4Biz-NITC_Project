# P01 · Nền monorepo, contracts, data

> **Tóm tắt.** Dựng khung pnpm monorepo TypeScript, gói `@biz/contracts` (zod cho mọi thứ đi qua ranh giới giữa các khối), gói `@biz/data` đọc gói dữ liệu theo từng hồ sơ bằng `node:sqlite`, và lệnh `pnpm atom` để chạy riêng một khối. Mọi plan sau xây trên nền này.

Đợt 1, chạy song song với [P02](P02-mascot.md). Đọc trước: [Luật chung](README.md#luật-chung-mọi-plan-đều-theo).

## Làm gì

### 1. Khung monorepo

- `pnpm-workspace.yaml` với `apps/*`, `packages/*`. Root `package.json` thành `private: true`.
- Chuyển 4 dependency Astryx và StyleX hiện có ở root sang `apps/web/package.json`: tạo file đó với tên `@biz/web`, chưa cần code.
- `tsconfig.base.json`: strict, ESM, `moduleResolution: bundler`.
- Vitest chạy cho toàn workspace.
- Script ở root: `dev` (chạy `apps/api` và `apps/web` cùng lúc), `typecheck`, `test`, `atom`.
- Chạy TypeScript bằng `tsx`. Không dùng Docker.
- Đọc `.env` ở gốc bằng `process.loadEnvFile` có sẵn trong Node 24, không thêm thư viện dotenv.
- Không tạo `packages/mascot` (thuộc P02) và `packages/agent` (thuộc P03).

### 2. `packages/contracts`

Một file zod cho mỗi nhóm, kèm type suy ra từ zod.

| File | Nội dung | Nguồn |
| --- | --- | --- |
| `number.ts` | `TracedNumber`: `{ value, display, source: { table, column, rows }, formula }` | [Contract](../../ref/prototype/canvas/Contract.dc.html), [ASM §6.4-P5](../0.%20ASSIGNMENT.md:130) |
| `case.ts` | `CaseRow` (cột của `working_capital_cases`), `CaseData` (case, weekly, products, ar, ap, orders, docs, monthly), `CaseSummary` cho hàng đợi | [all_cases.json](../../ref/prototype/all_cases.json), [4. DATA_MAPPING](../4.%20DATA_MAPPING.md) |
| `role.ts` | `Role`: `owner`, `accountant`, `rm`, `ops` | [5. USER_FLOW](../5.%20USER_FLOW.md) |
| `status.ts` | Trạng thái hồ sơ: `none`, `consented`, `running`, `draft`, `pending`, `approved`, `returned` | [3. AGENT_REQUIREMENT](../3.%20AGENT_REQUIREMENT.md) bước 10 |
| `steps.ts` | Đầu ra từng bước 2–9: `Forecast`, `Analysis`, `Eligibility`, `Feasibility`, `Ranking`, `Gate`, `Scope`, `Recommendation`, `RecoType` (`borrow`, `partial`, `not_eligible`, `no_borrow`, `none`, `none_thin`) | đầu ra của `evaluate` trong [engine_body.js](../../ref/prototype/engine_body.js) |
| `params.ts` | `Params` (khớp `DEFAULTS` của engine) và dải hợp lệ cho từng tham số | [3. AGENT_REQUIREMENT](../3.%20AGENT_REQUIREMENT.md) mục 9 |
| `llm.ts` | `LlmJob` (`explainHealth`, `draftDossier`, `ask`, `classifyFlag`), `LlmCall` (model, token, chi phí, guardrail, có dùng dự phòng không), `GuardVerdict` | [P04](P04-llm.md) |
| `trace.ts` | `StepTrace` (bước, tên, ms, tóm tắt vào, ra, trạng thái), `RunTrace` | [P05](P05-orchestrator.md) |
| `api.ts` | Body và response của 13 endpoint trong Contract, thêm `GET /cases`, `GET /runs/{id}/trace`, `POST /demo/reset`; `ApiError` với 5 mã lỗi | [Contract](../../ref/prototype/canvas/Contract.dc.html) |

Hình dạng đầu ra các bước lấy đúng từ đầu ra thật của `evaluate`: chạy engine prototype trên SME0009 và SME0007, rồi viết zod khớp với đó.

### 3. `packages/data`

- `openDataset(path)` mở `working_capital.sqlite` ở chế độ chỉ đọc bằng `node:sqlite`.
- `listCases()` trả tóm tắt các hồ sơ.
- `loadCase(smeId)` trả `CaseData` cho đúng một hồ sơ:
  - `case`: dòng của `working_capital_cases` (đối chiếu từng cột với [all_cases.json](../../ref/prototype/all_cases.json)).
  - `weekly_cashflow_forecast`, `accounts_receivable`, `accounts_payable`, `sales_orders`, `credit_file_items`, `monthly_financials`: lọc theo `sme_id`.
  - `financing_products`: đủ 25 dòng.
- Câu SQL nào cũng có `WHERE sme_id = ?`. Không có hàm nào đọc nhiều hồ sơ cùng lúc, trừ `listCases` [ASM §Crit-Penalty](../0.%20ASSIGNMENT.md:193).
- Đường dẫn lấy từ `DATASET_PATH` trong `.env`.

### 4. `tools/atom.ts`

`pnpm atom <tên> --case SME0009 [--params '{"bufferDays":21}']`:
- Tìm mọi `packages/*/src/**/index.ts` có xuất `atom`.
- Gọi `atom.run({ smeId, data: loadCase(smeId), params })`.
- In JSON đầu ra.
- `pnpm atom --list` liệt kê các khối.

## Xong khi

- `pnpm install`, `pnpm typecheck`, `pnpm test` chạy sạch.
- Test của `@biz/data`:
  - `loadCase('SME0009').case` khớp dòng SME0009 trong `all_cases.json`, từng cột.
  - Số dòng `weekly` là 26.
  - Gọi `loadCase` với mã không tồn tại thì báo lỗi rõ.
- Test của contracts: đầu ra `evaluate` của engine prototype cho 7 hồ sơ mẫu parse được qua zod `steps.ts`. 7 hồ sơ: SME0009, SME1091, SME0007, SME1136, SME1123, SME0119, SME1301.
- `pnpm atom --list` chạy được, kể cả khi chưa có khối nào.
- Kiểm trace 0 lỗi.

## Không làm

Engine, LLM, API, giao diện.
