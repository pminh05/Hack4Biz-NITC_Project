# Business case (fixture)

## Cài đặt

| Khóa | Giá trị | Ghi chú |
| --- | --- | --- |
| `years` | 3 | Số năm sau triển khai |
| `discount_rate` | 12% | Chiết khấu mỗi năm |
| `hours_per_fte` | 1.760 | Giờ hiệu quả của một FTE mỗi năm |
| `adoption` | 20%, 50%, 80% | Năm 1, 2, 3 |
| `unit` | triệu đồng | |

## Đầu vào

| Khoản | Loại | Thấp | Cơ sở | Cao | Nguồn / giả định |
| --- | --- | --- | --- | --- | --- |
| Hoàn thiện MVP | CapEx | 1.500 | 1.200 | 1.000 | 4 người × 6 tháng |
| Tích hợp core banking | CapEx | 800 | 600 | 500 | [ĐIỀN: phạm vi] |
| Token LLM | OpEx | 120 | 100 | 80 | Giá OpenRouter, 12/2026 |
| Hạ tầng | OpEx | 60,5 | 50 | 40 | Gói Vercel Pro |
| Giờ RM tiết kiệm | Lợi ích | 1.800 | 2.600 | 3.400 | 2 giờ × 20.000 hồ sơ ÷ 1.760 |
| Thu nhập thêm | Lợi ích | [ĐIỀN: số] | 1.000 | 1.600 | [ĐIỀN: nguồn] |

## Kết quả

<!-- auto:business-case -->

Đơn vị: triệu đồng. 3 năm sau triển khai, chiết khấu 12%/năm, tỷ lệ áp dụng 20%, 50%, 80% theo năm.

| Chỉ số | Thấp | Cơ sở | Cao |
| --- | ---: | ---: | ---: |
| CapEx (năm 0) | 2.300 | 1.800 | 1.500 |
| OpEx, cộng 3 năm | 270,8 | 225 | 180 |
| Lợi ích, cộng 3 năm | 2.700 | 5.400 | 7.500 |
| Tổng chi phí (CapEx + OpEx) | 2.570,8 | 2.025 | 1.680 |
| Lợi ích ròng (Lợi ích − Tổng chi phí) | 129,3 | 3.375 | 5.820 |
| NPV (chiết khấu 12%) | -443,1 | 2.155,7 | 4.095,4 |
| ROI (Lợi ích ròng / Tổng chi phí) | 5% | 166,7% | 346,4% |
| Thời gian hoàn vốn | 34,8 tháng | 19,7 tháng | 14,6 tháng |

| Dòng tiền ròng | Năm 0 | Năm 1 | Năm 2 | Năm 3 |
| --- | ---: | ---: | ---: | ---: |
| Tỷ lệ áp dụng | — | 20% | 50% | 80% |
| Thấp | -2.300 | 323,9 | 809,8 | 1.295,6 |
| Cơ sở | -1.800 | 690 | 1.725 | 2.760 |
| Cao | -1.500 | 976 | 2.440 | 3.904 |

<!-- /auto:business-case -->
