# P03 · Engine bước 2–9

> **Tóm tắt.** Chuyển engine prototype (một file JS 28 KB, đã khớp đáp án mẫu) sang TypeScript và tách thành 8 khối, mỗi khối là một bước. Kết quả phải giống hệt prototype trên cả 1350 hồ sơ. Code tính mọi con số; LLM không đụng vào phần này [ASM §6.2](../0.%20ASSIGNMENT.md:109), [§Crit-SD](../0.%20ASSIGNMENT.md:189).

Đợt 2, chạy song song với [P04](P04-llm.md). Cần P01 xong. Đọc trước:
- [Luật chung](README.md#luật-chung-mọi-plan-đều-theo)
- [engine_body.js](../../ref/prototype/engine_body.js) và [qa.js](../../ref/prototype/qa.js)
- [3. AGENT_REQUIREMENT](../3.%20AGENT_REQUIREMENT.md) mục 4, 5, 8, 9

## Làm gì

Gói `packages/agent`: tạo `package.json` tên `@biz/agent` và `tsconfig` kế thừa từ root.

### `packages/agent/params.ts`

Tham số ĐỀ XUẤT ở một chỗ, lấy giá trị từ `DEFAULTS` của engine. Mỗi tham số có một dòng chú thích: ý nghĩa, nguồn, mã trace. Kiểm bằng zod `Params` của contracts [ASM §5.3](../0.%20ASSIGNMENT.md:93).

### 8 khối trong `packages/agent/src/steps/`

| Khối | Bước | Lấy từ hàm prototype | Trace |
| --- | --- | --- | --- |
| `analyze` | 2. Phân tích | `buildCtx`, `analysis`, `causes` | [ASM §6.2-Analyze](../0.%20ASSIGNMENT.md:113) |
| `forecast` | 3. Dự báo | `cashflow` | [ASM §6.2-Forecast](../0.%20ASSIGNMENT.md:114), [§AppA-RefCash](../0.%20ASSIGNMENT.md:216) |
| `eligibility` | 4. Lọc Phụ lục A | `appA` | [ASM §AppA](../0.%20ASSIGNMENT.md:199), [§5.2](../0.%20ASSIGNMENT.md:89) |
| `feasibility` | 5. Kiểm khả thi | `evalProduct`, `cashRecovery`, `sourceOf`, `rateOf` | [ASM §6.2-Evaluate](../0.%20ASSIGNMENT.md:115) |
| `rank` | 6. Xếp hạng | `rank` | [ASM §6.2-Evaluate](../0.%20ASSIGNMENT.md:115) |
| `gate` | 7. Cổng "có nên vay không" | khối gate trong `evaluate` | [ASM §2-Q4](../0.%20ASSIGNMENT.md:43) |
| `scope` | 8. Phạm vi tư vấn, phương án VPBank | khối VPBank trong `evaluate`, `whatMakesBetter` | [ASM §5.1](../0.%20ASSIGNMENT.md:81), [§6.3](../0.%20ASSIGNMENT.md:118) |
| `recommend` | 9. Khuyến nghị, giấy tờ, kế hoạch không vay | phần còn lại của `evaluate`, `nonLoan`, `checklist`, `conditionalAdvice` | [ASM §6.2-Recommend](../0.%20ASSIGNMENT.md:116) |

- Mỗi khối xuất một hàm thuần và `atom`. `atom.run` tự gọi các bước trước nó, để chạy riêng được.
- `src/steps/evaluate.ts` ghép 8 bước, cho ra đúng đầu ra của `evaluate` prototype.
- `src/steps/format.ts` gom các hàm định dạng: `vnd`, `short`, `dmy`, `pct`.

### Truy nguồn số

Mọi con số khách sẽ thấy đều trả về dạng `TracedNumber`: nhu cầu vốn, số dư thấp nhất, tuần âm đầu tiên, số tiền vay, lãi, phí, tổng chi phí, ngày tiền về. Nguồn và cách tính chép theo hàm `trace` trong [main_logic.js](../../ref/prototype/main_logic.js) [ASM §6.4-P5](../0.%20ASSIGNMENT.md:130).

Ngoài ra, thâm hụt thực tế B(k) phải đi tách riêng khỏi mức nên giữ (buffer) [ASM §6.2-Forecast](../0.%20ASSIGNMENT.md:114).

## Xong khi

| Test | Đạt khi |
| --- | --- |
| Dòng tiền | 50/50 dòng của [practice_t1_cashflow.csv](../../H4B%20S1_Round%202_Topic%201_dataset/ai-working-capital-financing/practice_set/practice_t1_cashflow.csv): số dư thấp nhất, tuần thấp nhất, tuần âm đầu tiên |
| Phụ lục A | 684/684 cột `phu_hop` của [practice_t1_eligibility.csv](../../H4B%20S1_Round%202_Topic%201_dataset/ai-working-capital-financing/practice_set/practice_t1_eligibility.csv); mỗi sản phẩm bị loại có lý do |
| Giống prototype | Trên cả 1350 hồ sơ, đầu ra TS bằng đúng đầu ra JS prototype. Nạp JS bằng `new Function`, như qa.js; bỏ qua các trường `TracedNumber` mới thêm |
| 7 hồ sơ mẫu | Xem bảng dưới |
| Số tiền | Không vượt nhu cầu, trần sản phẩm, giá trị nguồn; không tài trợ một nguồn hai lần |

| Hồ sơ | Loại khuyến nghị | Phương án đầu, số tiền |
| --- | --- | --- |
| SME0009 | `borrow` | P-MB-WC, 5,31 tỷ |
| SME1091 | `borrow` | P-VPB-FACT, 4,04 tỷ |
| SME0007 | `no_borrow` | — |
| SME1136 | `borrow` | P-VPB-PO, 3,89 tỷ |
| SME1136, ngày nộp 15/12/2026 | `partial` | P-VPB-REV |
| SME1123 | `no_borrow` | — |
| SME0119 | `none_thin` | — |
| SME1301 | `no_borrow` | — |

Thêm vào đó:
- `pnpm atom forecast --case SME0009` in ra dòng tiền 26 tuần.
- Mỗi khối có README một màn hình.
- Kiểm trace 0 lỗi.

## Không làm

Lời văn của LLM, kho dữ liệu, API.
