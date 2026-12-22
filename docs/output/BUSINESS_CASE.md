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

## Biến gốc

Mỗi số tiền ở bảng Đầu vào tính ra từ các biến này. Tính cho VPBank, bên bỏ tiền; lợi ích của chủ SME nêu riêng, không cộng vào ROI.

| Biến | Thấp | Cơ sở | Cao | Nguồn / giả định |
| --- | ---: | ---: | ---: | --- |
| Khách hàng doanh nghiệp của VPBank | 200.000 | 200.000 | 200.000 | "Gần 200.000 doanh nghiệp" cuối 2025, [Tạp chí Tòa án, 16/04/2026](https://tapchitoaan.vn/sau-sac-hoa-chien-luoc-phan-khuc-vpbank-mo-ra-du-dia-tin-dung-moi-nhu-the-nao15379.html) |
| Tỷ lệ doanh nghiệp chế biến, chế tạo | 15,3% | 15,3% | 15,3% | 128,4 nghìn trên 838.753 doanh nghiệp có kết quả sản xuất kinh doanh, 31/12/2024, [Sách trắng doanh nghiệp Việt Nam 2026](https://api.vcci.com.vn/storage/fileskhac/6ae2fb0d6d5d5.pdf). Giả định khách hàng VPBank có cơ cấu ngành như cả nước |
| Tập mục tiêu khi mở rộng (khách hàng) | 30.600 | 30.600 | 30.600 | 200.000 × 15,3%. Thí điểm ở dệt may: khoảng 1.700 khách hàng (7.000 doanh nghiệp dệt may, ước tính của VITAS qua [B&Company, 26/12/2024](https://b-company.jp/?p=18897)) |
| Khách hàng có hồ sơ vốn lưu động mỗi năm | 15% | 20% | 25% | Giả định |
| Hồ sơ mỗi năm khi dùng đầy đủ | 4.590 | 6.120 | 7.650 | Tập mục tiêu × tỷ lệ trên |
| Giờ RM làm tay mỗi hồ sơ | 2 | 5 | 8 | 2 đến 8 giờ, [Bain, 17/11/2021](https://www.bain.com/insights/digital-lending-can-resolve-the-service-dilemma-for-smes/); mức giữa là giả định |
| Tỷ lệ giờ tiết kiệm | 30% | 30% | 30% | Mục tiêu thí điểm ở BRD, phần chỉ số thành công |
| Chi phí một RM mỗi năm (triệu đồng) | 428 | 428 | 428 | Thu nhập bình quân nhân viên VPBank 35,7 triệu/tháng, nửa đầu 2026, [VnBusiness, 28/07/2026](https://vnbusiness.vn/techcombank-vpbank-va-vib-cong-bo-thu-nhap-nhan-vien-nua-dau-nam-2026-voi-nhung-con-so-bat-ngo.html). Chưa gồm phần bảo hiểm người sử dụng lao động đóng |
| Hồ sơ thành khoản tài trợ mới của VPBank | 3% | 5% | 7% | Giả định: chỉ tính khoản không có nếu thiếu Biziness |
| Khoản tài trợ mới mỗi năm khi dùng đầy đủ | 138 | 306 | 536 | Số hồ sơ × tỷ lệ trên |
| Dư nợ bình quân năm mỗi khoản (triệu đồng) | 1.500 | 1.500 | 1.500 | Giả định |
| Biên sau rủi ro | 0,93% | 1,76% | 2,06% | NIM × (1 − CIR) − chi phí tín dụng. Cơ sở: 5,5%, 24,3%, 2,4% (dự báo 2026, [MBS, 22/10/2025](https://www.mbs.com.vn/files/uploads/2025/10/VPB-Revaluation-following-the-VPBankS-IPO.pdf)). Thấp: NIM 4,4% ([Viet Nam News, 23/04/2026](https://vietnamnews.vn/economy/1780052/vpbank-eyes-record-1-65-billion-profit-and-capital-expansion.html)). Cao: chi phí tín dụng 2,1% của quý III/2025 (MBS) |

## Đầu vào

CapEx tính một lần. OpEx và Lợi ích tính cho **một năm** ở mức dùng đầy đủ (100% tập mục tiêu), nhân tỷ lệ áp dụng ở bảng Cài đặt. OpEx cố định trả đủ mỗi năm, không phụ thuộc mức dùng. Đơn vị triệu đồng.

| Khoản | Loại | Thấp | Cơ sở | Cao | Nguồn / giả định |
| --- | --- | --- | --- | --- | --- |
| Hoàn thiện MVP thành sản phẩm (nhân công phát triển) | CapEx | 3.500 | 2.000 | 1.500 | Giả định khối lượng: 7 người × 10 tháng, 5 × 8, 5 × 6. Đơn giá 50 triệu/người/tháng: lương trung vị IT 25,3–50,1 triệu (ITviec 2025–2026, đăng lại 10/04 và 22/11/2026), bình quân đội 39,4 triệu, cộng khoảng 25% chi phí sử dụng lao động (giả định) |
| Tích hợp core banking, CIC, hóa đơn điện tử thay dữ liệu giả lập | CapEx | 2.800 | 1.600 | 1.000 | Giả định khối lượng: 4 người × 14, 8, 5 tháng, cùng đơn giá |
| Rà soát bảo mật, pháp lý, kiểm thử với RM | CapEx | 1.200 | 800 | 600 | Giả định: 24, 16, 12 tháng công, cùng đơn giá |
| Bảo trì, cập nhật tham số và danh mục sản phẩm | OpEx cố định | 1.800 | 1.200 | 900 | Giả định: 3, 2, 1,5 người làm cả năm, cùng đơn giá; trả đủ mọi năm |
| Hạ tầng (Vercel, Supabase, giám sát) | OpEx cố định | 400 | 250 | 220 | Supabase Team 599 USD/tháng và Vercel Pro 20 USD/người/tháng × 5 người (bảng giá xem 12/2026), tỷ giá bán Vietcombank 26.250 đồng/USD (15/12/2026) = khoảng 220 triệu; phần còn lại là dự phòng (giả định) |
| Token LLM | OpEx | 60 | 8 | 2 | Giả định 0,50 / 0,05 / 0,01 USD mỗi hồ sơ; đo thật 17/12/2026: 0,00141 USD cho 14 lượt gọi |
| Thời gian RM duyệt lời tư vấn | OpEx | 559 | 497 | 466 | Giả định 30 / 20 / 15 phút mỗi hồ sơ × số hồ sơ × chi phí một giờ RM |
| Giờ RM tiết kiệm (gom số liệu, phân tích dòng tiền, so sản phẩm) | Lợi ích | 670 | 2.234 | 4.469 | Số hồ sơ × 2 / 5 / 8 giờ làm tay (Bain, 17/11/2021) × 30% (mục tiêu của BRD) × chi phí một giờ RM |
| Thu nhập thêm từ khoản tài trợ vốn lưu động mới | Lợi ích | 1.921 | 8.078 | 16.547 | Số khoản mới × dư nợ bình quân 1,5 tỷ (giả định) × biên sau rủi ro 0,93% / 1,76% / 2,06% |

## Kết quả

<!-- auto:business-case -->

Đơn vị: triệu đồng. 3 năm sau triển khai, chiết khấu 12%/năm, tỷ lệ áp dụng 20%, 50%, 80% theo năm.

| Chỉ số | Thấp | Cơ sở | Cao |
| --- | ---: | ---: | ---: |
| CapEx (năm 0) | 7.500 | 4.400 | 3.100 |
| OpEx, cộng 3 năm | 7.528,5 | 5.107,5 | 4.062 |
| Lợi ích, cộng 3 năm | 3.886,5 | 15.468 | 31.524 |
| Tổng chi phí (CapEx + OpEx) | 15.028,5 | 9.507,5 | 7.162 |
| Lợi ích ròng (Lợi ích − Tổng chi phí) | -11.142 | 5.960,5 | 24.362 |
| NPV (chiết khấu 12%) | -10.522,9 | 3.362 | 17.770,1 |
| ROI (Lợi ích ròng / Tổng chi phí) | -74,1% | 62,7% | 340,2% |
| Thời gian hoàn vốn | không hoàn vốn | 24,8 tháng | 12,1 tháng |

| Dòng tiền ròng | Năm 0 | Năm 1 | Năm 2 | Năm 3 |
| --- | ---: | ---: | ---: | ---: |
| Tỷ lệ áp dụng | — | 20% | 50% | 80% |
| Thấp | -7.500 | -1.805,6 | -1.214 | -622,4 |
| Cơ sở | -4.400 | 511,4 | 3.453,5 | 6.395,6 |
| Cao | -3.100 | 2.989,6 | 9.154 | 15.318,4 |

<!-- /auto:business-case -->

Kịch bản cơ sở hoàn vốn sau 25 tháng, ROI 63%. Kịch bản cao hoàn vốn sau 12 tháng; kịch bản thấp không hoàn vốn trong 3 năm. Nếu chỉ làm dệt may (khoảng 1.700 khách hàng) thì chưa hoàn vốn: NPV về 0 ở khoảng 21.500 khách hàng mục tiêu, nên dệt may là bước thí điểm trước khi mở sang doanh nghiệp sản xuất khác.

Giả định nhạy nhất là tỷ lệ hồ sơ thành khoản tài trợ mới: còn 3% thay vì 5% thì ROI cơ sở giảm xuống 12% và NPV âm 343 triệu. Bỏ hẳn phần giờ RM tiết kiệm, ROI vẫn 27%; chỉ tính giờ RM mà không có thu nhập thêm thì không hoàn vốn.
