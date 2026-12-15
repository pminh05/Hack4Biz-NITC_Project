# Plans build Biziness

> **Tóm tắt.** Build web app Biziness thật từ luồng đã chốt trên canvas. Có 12 plan, mỗi plan là một khối atomic, chạy theo 6 đợt, mỗi đợt 2 plan để vừa quota. Sau mỗi đợt, Claude chạy test, commit từng khối lên `main` và cập nhật bảng trạng thái bên dưới. Tài liệu nộp (slide, BRD, API spec, prompt doc, README Testing) không thuộc các plan này: người dùng tự viết sau.

Đích: MVP chạy trọn luồng 3 vai cho 4 tình huống [ASM §6.1](../0.%20ASSIGNMENT.md:105), [§7](../0.%20ASSIGNMENT.md:132), có đủ 5 bảo vệ [§6.4](../0.%20ASSIGNMENT.md:122).

## Nguồn sự thật

| Cần gì | Ở đâu |
| --- | --- |
| Đề bài | [docs/0. ASSIGNMENT.md](../0.%20ASSIGNMENT.md) |
| 10 bước của agent, 5 loại khuyến nghị, kiểm thử | [docs/3. AGENT_REQUIREMENT.md](../3.%20AGENT_REQUIREMENT.md) |
| Cột dữ liệu nào dùng cho việc gì, trường cần che | [docs/4. DATA_MAPPING.md](../4.%20DATA_MAPPING.md) |
| Luồng người dùng | [docs/5. USER_FLOW.md](../5.%20USER_FLOW.md) |
| Canvas đã chốt (bản sống) | https://claude.ai/artifact/8ZjzwwAZoWstGXqgxxPekv |
| Engine prototype, đã khớp đáp án mẫu 50/50 và 684/684 | [ref/prototype/engine_body.js](../../ref/prototype/engine_body.js), cách kiểm: [qa.js](../../ref/prototype/qa.js) |
| Logic và toàn bộ chữ của prototype | [ref/prototype/main_logic.js](../../ref/prototype/main_logic.js) |
| Khung HTML các màn khách | [ref/prototype/kh_screens.html](../../ref/prototype/kh_screens.html), [tpl_new.html](../../ref/prototype/tpl_new.html) |
| Ảnh từng màn, web 1440 và điện thoại 390 (mở bằng trình duyệt) | [ref/prototype/screens/](../../ref/prototype/screens/gallery.html) |
| Kiến trúc, 13 endpoint, mô hình dữ liệu | [ref/prototype/canvas/](../../ref/prototype/canvas/Contract.dc.html) |
| Token màu, chữ, khoảng cách của Vona | [ref/prototype/vona/tokens.json](../../ref/prototype/vona/tokens.json) |
| 17 trạng thái mở sẵn của các màn | [ref/prototype/presets.json](../../ref/prototype/presets.json) |
| Dòng hồ sơ mẫu (1350 hồ sơ, 25 sản phẩm) | [ref/prototype/all_cases.json](../../ref/prototype/all_cases.json) |
| Gói dữ liệu, chỉ đọc | [working_capital.sqlite](../../H4B%20S1_Round%202_Topic%201_dataset/ai-working-capital-financing/data/working_capital.sqlite), [practice_set/](../../H4B%20S1_Round%202_Topic%201_dataset/ai-working-capital-financing/practice_set/README.md) |

Khi prototype và tài liệu khác nhau, theo thứ tự: đề > canvas đã chốt > prototype > tài liệu team.

## Cấu trúc repo đích

```text
apps/web              React + Vite + Astryx, theme Vona            (P06, P08, P09, P10)
apps/api              Fastify, /api/v1                              (P07)
packages/contracts    zod: mọi đầu vào, đầu ra, mã lỗi              (P01)
packages/data         đọc gói dữ liệu bằng node:sqlite, theo hồ sơ  (P01)
packages/mascot       Bizziz: hình, component React, bảng trạng thái (P02)
packages/agent
  params.ts           tham số ĐỀ XUẤT, sửa ở một chỗ                (P03)
  prompts/*.md        prompt có số phiên bản                        (P04)
  src/steps/*         bước 2–9, code thuần                          (P03)
  src/llm/*           client OpenRouter, 4 việc LLM, guardrail      (P04)
  src/orchestrator/*  chạy 10 bước, kho app.sqlite, duyệt, dấu vết  (P05)
tests/e2e             Playwright, 4 tình huống                      (P11)
tools/atom.ts         chạy riêng một khối: pnpm atom <tên> --case SME0009 (P01)
```

## Luật chung (mọi plan đều theo)

1. **Atomic.** Một khối là một thư mục gồm `index.ts` (xuất `atom = { name, run }`), file test cạnh nó, và `README.md` dài đúng một màn hình: làm gì, vào gì, ra gì, lệnh chạy riêng, mã trace. Hợp đồng vào ra là zod trong `packages/contracts`.
2. **Code ngắn và thông minh.** Mỗi file khoảng dưới 200 dòng, hàm ngắn, tên rõ, không lớp trừu tượng thừa, không comment kể lể. Ưu tiên ít thư viện: Node 24 có sẵn `fetch` và `node:sqlite`.
3. **Chỉ ghi trong thư mục của plan mình.** Cần sửa file chung (root `package.json`, contracts) thì ghi rõ trong báo cáo cuối, không tự sửa phần của plan khác.
4. **Không commit, không push.** Claude kiểm rồi tự commit từng khối lên `main`, dòng cuối commit dạng `Refs: ASM §6.2-Forecast, §AppA-RefCash`.
5. **Trace.** Code mang mã dạng chữ, ví dụ `// [ASM §AppA-9] no matching funding source`. Markdown mang mã dạng link; chạy `python tools/check_trace_links.py --fix` rồi `python tools/check_trace_links.py`: không được có lỗi nào ở file mình tạo ([quy tắc](../../AGENT.md)). 6 lỗi có sẵn từ trước ở `SKILLS_GUIDE.md` và `docs/0`–`3` không tính, và không ai sửa chúng trong các plan này.
6. **5 bảo vệ không được thủng.**
   - Khách không thấy khuyến nghị trước khi chuyên viên duyệt [ASM §6.4-P1](../0.%20ASSIGNMENT.md:126).
   - Không có chữ "phê duyệt", "được vay", "giải ngân" trên màn khách, và không có nút vay, ký [§6.4-P2](../0.%20ASSIGNMENT.md:127).
   - Có bước ghi đồng ý [§6.4-P3](../0.%20ASSIGNMENT.md:128).
   - Tên khách, nhà cung cấp, mã số thuế được che trong prompt và log [§6.4-P4](../0.%20ASSIGNMENT.md:129).
   - Con số nào cũng truy được nguồn [§6.4-P5](../0.%20ASSIGNMENT.md:130).
7. **Mỗi request chỉ đọc dữ liệu của một hồ sơ** [ASM §Crit-Penalty](../0.%20ASSIGNMENT.md:193).
8. **Chữ tiếng Việt khách thấy** nằm hết ở `apps/web/src/copy/vi.ts`. Giọng như prototype: ngắn, xưng "anh/chị", không mã nội bộ (không SME…, không T4, không §).
9. **Không đụng:** Docker, `docs/` (trừ báo cáo của P12), `.env`, gói dữ liệu.
10. **Xong khi:** `pnpm typecheck`, `pnpm test` sạch, khối chạy riêng được bằng `pnpm atom`, kiểm trace 0 lỗi, báo cáo cuối liệt kê file đã tạo và việc còn dở.

## 6 đợt

Mỗi lượt chạy một đợt. Hai plan trong đợt chạy song song, trừ đợt 4 chạy nối tiếp vì màn khách cần API chạy được.

| Đợt | Plan A | Plan B | Cách chạy |
| --- | --- | --- | --- |
| 1 | [P01 Nền monorepo, contracts, data](P01-foundation.md) | [P02 Mascot Bizziz](P02-mascot.md) | song song |
| 2 | [P03 Engine bước 2–9](P03-engine.md) | [P04 LLM và guardrail](P04-llm.md) | song song |
| 3 | [P05 Orchestrator và kho](P05-orchestrator.md) | [P06 Nền web](P06-web-foundation.md) | song song |
| 4 | [P07 API](P07-api.md) | [P08 Màn khách 1: vào app, Tổng quan, Dòng tiền](P08-customer-onboarding.md) | nối tiếp P07 → P08 |
| 5 | [P09 Màn khách 2: Phương án, Giấy tờ, Hỏi Bizziz](P09-customer-plan.md) | [P10 Console chuyên viên và Vận hành](P10-console.md) | song song |
| 6 | [P11 E2E 4 tình huống](P11-e2e.md) | [P12 Review và an toàn](P12-review.md) | song song |

## Trạng thái

| Plan | Trạng thái | Commit |
| --- | --- | --- |
| P01 | xong · 71 test đạt | 7e2150f |
| P02 | xong · hình ví đạt kiểm strict | a8ae42a |
| P03 | xong · 50/50, 684/684, giống prototype trên 6750 lượt | cacf87c |
| P04 | xong · 68 test, đã chạy thử OpenRouter thật | 20cdda3 |
| P05 | xong · 41 test, tự kiểm 13/13 | a6dcc7d |
| P06 | xong · astryx doctor đạt 26/26 | 021fb44 |
| P07 | xong · 20 test API, `pnpm dev` chạy cả hai | e8a29db |
| P08 | xong · 6 màn khách, đi trọn SME0009, SME0007 | 37120d2 |
| P09 | xong · 4 hồ sơ đi trọn, chat 6 câu mẫu | 0e151e2 |
| P10 | xong · duyệt, trả lại, tham số, 13/13, dấu vết agent | a20ecfd |
| P11 | xong · 18/18 test Playwright đạt | b7209b0 |
| P12 | xong · 2 lượt review, 28 lỗi (2 nghiêm trọng, 9 quan trọng, 17 nhỏ); đã sửa hết | 6698589, 0b2a755, 3b14b13, b34be45, dde8997, (commit lỗi 10, 27) |

## Ghi chú giữa các đợt

- Sau đợt 1: P06 phải định nghĩa biến CSS `--vona-primary` và `--vona-on-primary` cho cả hai theme, nếu không mắt Bizziz không hiện. Ruy băng của trạng thái `working`, `done` đang dùng màu mặc định của thư viện.
- Sau đợt 1: dữ liệu từ `@biz/data` đã che sẵn (KH-01, NCC-01), không có tên công ty và mã số thuế. Bảng lỗi có thêm `NOT_FOUND`, `FORBIDDEN_ROLE`, `INVALID_INPUT`.
- Khung `packages/agent` (package.json, tsconfig, `src/index.ts`) do Claude tạo trước đợt 2 để P03 và P04 không giẫm nhau.
- Sau đợt 2: P05 phải gọi engine thật (`evaluate` trong `src/steps`), không dùng `src/llm/prototype.ts` (chỉ để test). Hàm định dạng đang có hai bản (`steps/format.ts`, `llm/format.ts`), gộp khi rảnh.
- Sau đợt 2: vài chuỗi engine giữ nguyên từ prototype còn mã nội bộ ("ở T21", "(§AppA-7)"). P08, P09 không được hiện nguyên văn cho khách; dùng `plainNum` như prototype.
- Sau đợt 2, chạy thử OpenRouter thật: `z-ai/glm-5.3:free` bị giới hạn lượt (HTTP 429) ở mọi lần gọi; `upstage/solar-mini-4-5` dùng được 93% câu trả lời, rẻ nhất. Nên cân nhắc đưa solar lên làm model chính trong `.env` (người dùng quyết).
- Sau đợt 3: màn gắn vào router ở `apps/web/src/routes.ts` (thêm component làm tham số cuối của dòng trong `SCREENS`); màn không tự vẽ banner, dòng miễn trừ, tab hay PageHeader vì khung đã có. Gọi API bằng `useCase().act(...)` và `useApiData(...)`. Orchestrator: `createOrchestrator()` trong `@biz/agent`, lỗi `OrchestratorError` có `.code`, `.status`.
- Sau đợt 4 (P07): danh sách hồ sơ (`GET /cases`) có thêm `runId` của lượt đang chạy, để màn khách theo dõi lượt chạy lại sau khi chuyên viên trả hồ sơ. `LLM_MODE=mock` trong `.env` để demo không cần mạng.
- Sau P08: màn khách mới gọi `useLanding(...)`, dùng `forCustomer` cho mọi con số hiện cho khách, `useApprovedDossier` để chỉ tải lời tư vấn sau khi duyệt. Còn mở: lịch chọn ngày hiện tiếng Anh; gói JS 1,86 MB (nên tách theo màn).
- Sau P10: web đang giữ bản sao trần chi tiêu LLM và tham số mặc định vì API chưa trả hai thứ này; hàm định dạng có 4 bản (steps, llm, web lib, console) cần gộp. Kiểm thử chạy theo tham số hiện tại: đặt ngày nộp 15/12 thì §7-S4 trượt (12/13) là đúng.
- Sau khi sửa theo P12 (0b2a755): còn mở #10 hàm định dạng lặp ở web (`lib/plain.ts`, `screens/console/format.ts`; server đã làm sạch chữ cho khách nên phần web giờ thừa), #15 lịch chọn ngày tiếng Anh, #16 gói JS 1,86 MB, #19 `vi.ts` dài. Chạy lại phân tích chỉ khi hồ sơ `consented` hoặc `returned`.
- Sau P11: cả 12 plan đã xong và commit. Còn một lượt dọn web (gộp hàm định dạng, lịch tiếng Việt, tách gói JS, tách `vi.ts`, giờ demo ở Nhật ký, cột Chi tiết ở Kiểm thử, đặt lại demo kèm tham số), rồi chạy lại `pnpm e2e`.
- Xong lượt dọn web (695c391, 3b14b13): `pnpm test` 342/342, `pnpm e2e` 18/18. Việc tiếp theo nằm ngoài 12 plan: đưa lên cloud (Vercel và Supabase, xem bộ nhớ quyết định) và việc của nhóm ở [6. TEAM_TODO](../6.%20TEAM_TODO.md).
