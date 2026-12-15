# Business case

Chi phí đầu tư (CapEx), chi phí vận hành (OpEx), lợi ích và ROI theo ba kịch bản thấp, cơ sở, cao, cho một hai slide tổng quan [ASM §8.2](../0.%20ASSIGNMENT.md:171). Lệnh xuất tính ra `Business-Case.xlsx` có công thức, rồi điền số vào slide qua `{{bc.…}}`.

> 💡 Giám khảo chấm "business case thuyết phục" [ASM §Crit-DOC](../0.%20ASSIGNMENT.md:191) và tham số có lý do [ASM §Crit-BA](../0.%20ASSIGNMENT.md:188). Mỗi số một nguồn hoặc một giả định ghi rõ; không lấy bộ dữ liệu làm bằng chứng quy mô thị trường [ASM §4](../0.%20ASSIGNMENT.md:60).

## Cài đặt

Mặc định của đề, dùng nếu không có nguồn có ngày khác [ASM §AppB](../0.%20ASSIGNMENT.md:234). Đổi số nào thì ghi nguồn ở cột Ghi chú và ở phần tham số của BRD.

| Khóa | Giá trị | Ghi chú |
| --- | --- | --- |
| `years` | 3 | Số năm sau khi triển khai [ASM §AppB](../0.%20ASSIGNMENT.md:234) |
| `discount_rate` | 12% | Chiết khấu mỗi năm [ASM §AppB](../0.%20ASSIGNMENT.md:234) |
| `hours_per_fte` | 1760 | Giờ làm việc hiệu quả của một FTE mỗi năm [ASM §AppB](../0.%20ASSIGNMENT.md:234) |
| `adoption` | 20%, 50%, 80% | Tỷ lệ tập mục tiêu dùng sản phẩm, năm 1, 2, 3 [ASM §AppB](../0.%20ASSIGNMENT.md:234) |
| `unit` | triệu đồng | Mọi số tiền trong bảng dưới |

## Đầu vào

CapEx tính một lần; OpEx và Lợi ích tính cho **một năm** ở mức dùng đầy đủ (100% tập mục tiêu), tỷ lệ áp dụng ở bảng trên. Đơn vị triệu đồng.

| Khoản | Loại | Thấp | Cơ sở | Cao | Nguồn / giả định |
| --- | --- | --- | --- | --- | --- |
| Hoàn thiện MVP thành sản phẩm (nhân công phát triển) | CapEx | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: số người × số tháng × chi phí tháng, nguồn lương] |
| Tích hợp core banking, CIC, hóa đơn điện tử thay dữ liệu giả lập | CapEx | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: giả định phạm vi tích hợp] |
| Rà soát bảo mật, pháp lý, kiểm thử với RM | CapEx | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: căn cứ, xem 7. POLICY_CONSTRAINT] |
| Token LLM | OpEx | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: chi phí mỗi hồ sơ (màn Dấu vết agent) × số hồ sơ mỗi năm, ngày xem giá OpenRouter] |
| Hạ tầng (Vercel, Supabase, giám sát) | OpEx | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: gói dịch vụ, ngày xem bảng giá] |
| Bảo trì, cập nhật tham số và danh mục sản phẩm | OpEx | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: giả định] |
| Thời gian RM duyệt lời tư vấn | OpEx | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: phút mỗi hồ sơ × số hồ sơ ÷ 60 ÷ 1.760 × chi phí một FTE] |
| Giờ RM tiết kiệm (gom số liệu, phân tích dòng tiền, so sản phẩm) | Lợi ích | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: giờ tiết kiệm mỗi hồ sơ × số hồ sơ ÷ 1.760 × chi phí một FTE; nguồn giờ làm tay hiện nay] |
| Thu nhập thêm từ khoản tài trợ vốn lưu động mới | Lợi ích | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: số khoản × dư nợ bình quân × biên lãi ròng và phí; nguồn công khai có ngày] |
| [ĐIỀN: khoản khác nếu có, ví dụ giảm tổn thất nhờ khớp nguồn trả nợ] | [ĐIỀN: loại] | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: số] | [ĐIỀN: nguồn] |

> 💡 Tập mục tiêu (số SME, số hồ sơ mỗi năm) là số thị trường: cần nguồn công khai có ngày, ghi ở BRD mục 1 [ASM §Crit-BA](../0.%20ASSIGNMENT.md:188). Giờ làm tay hiện nay nên lấy từ phỏng vấn RM có ngày.

> 💡 Chi phí vốn, PD, LGD là tùy chọn; dùng thì phải dẫn nguồn công khai có ngày [ASM §8.2](../0.%20ASSIGNMENT.md:171). Ngân hàng định giá khoản vay theo lợi nhuận sau rủi ro: thu nhập lãi và phí, trừ chi phí vốn, chi phí vận hành và tổn thất dự kiến PD × LGD × EAD [ASM §AppC-N10](../0.%20ASSIGNMENT.md:276). App không tự sinh PD ([4. DATA_MAPPING, mục 11](../4.%20DATA_MAPPING.md)).

## Kết quả

<!-- auto:business-case -->

Đơn vị: triệu đồng. 3 năm sau triển khai, chiết khấu 12%/năm, tỷ lệ áp dụng 20%, 50%, 80% theo năm.

| Chỉ số | Thấp | Cơ sở | Cao |
| --- | ---: | ---: | ---: |
| CapEx (năm 0) | 0 | 0 | 0 |
| OpEx, cộng 3 năm | 0 | 0 | 0 |
| Lợi ích, cộng 3 năm | 0 | 0 | 0 |
| Tổng chi phí (CapEx + OpEx) | 0 | 0 | 0 |
| Lợi ích ròng (Lợi ích − Tổng chi phí) | 0 | 0 | 0 |
| NPV (chiết khấu 12%) | 0 | 0 | 0 |
| ROI (Lợi ích ròng / Tổng chi phí) | — | — | — |
| Thời gian hoàn vốn | 0 tháng | 0 tháng | 0 tháng |

| Dòng tiền ròng | Năm 0 | Năm 1 | Năm 2 | Năm 3 |
| --- | ---: | ---: | ---: | ---: |
| Tỷ lệ áp dụng | — | 20% | 50% | 80% |
| Thấp | 0 | 0 | 0 | 0 |
| Cơ sở | 0 | 0 | 0 | 0 |
| Cao | 0 | 0 | 0 | 0 |

<!-- /auto:business-case -->

[ĐIỀN: 2–3 câu đọc kết quả: kịch bản nào hoàn vốn, giả định nào nhạy nhất]
