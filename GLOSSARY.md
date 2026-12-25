# Vona

Ngôn ngữ chung của team cho bài toán vốn lưu động SME, Hack4Biz Round 2 Topic 1. Mỗi thuật ngữ trace về một mã trong đề ([docs/0. ASSIGNMENT.md](docs/0.%20ASSIGNMENT.md)); bấm mã để mở đúng dòng.

## Phân khúc và người dùng

**SME sản xuất theo đơn**:
Doanh nghiệp nhỏ và vừa sản xuất hoặc gia công theo hợp đồng với khách tổ chức (dệt may, gỗ nội thất, cơ khí, bao bì, chế biến thực phẩm), chi tiền nguyên liệu trước và thu tiền sau khi giao. Phân khúc mục tiêu của Vona [ASM §3](docs/0.%20ASSIGNMENT.md:48).
_Avoid_: SME sản xuất (quá rộng), doanh nghiệp công nghiệp

**Duyệt của RM**:
Bước RM xem và chấp nhận một **Khuyến nghị** trước khi khuyến nghị tới khách. Không phải phê duyệt khoản vay [ASM §6.4-P1](docs/0.%20ASSIGNMENT.md:126), [§6.4-P2](docs/0.%20ASSIGNMENT.md:127).
_Avoid_: phê duyệt, duyệt vay

**Phạm vi tư vấn**:
Tập sản phẩm được phép xét cho một hồ sơ: thị trường (cố vấn trung lập trên danh mục thị trường) hoặc chỉ VPBank [ASM §5.1](docs/0.%20ASSIGNMENT.md:81).
_Avoid_: scope, kênh

## Dòng tiền

**Thâm hụt thực tế**:
Số dư cuối tuần B(k) âm, tính đúng định nghĩa vị thế tiền mặt tham chiếu của đề, chưa cộng **Buffer an toàn** [ASM §AppA-RefCash](docs/0.%20ASSIGNMENT.md:216), [§6.2-Forecast](docs/0.%20ASSIGNMENT.md:114).
_Avoid_: số thiếu, mức thiếu, nhu cầu vốn

**Buffer an toàn**:
Khoản đệm team chọn để số dư không chạm 0, luôn hiển thị tách khỏi **Thâm hụt thực tế** [ASM §6.2-Forecast](docs/0.%20ASSIGNMENT.md:114), [§5.3](docs/0.%20ASSIGNMENT.md:93).
_Avoid_: mức an toàn, biên an toàn

**Nhu cầu vốn**:
Số tiền doanh nghiệp cần thêm để vượt qua **Thâm hụt thực tế** và giữ **Buffer an toàn**, trước khi xét sản phẩm nào [ASM §2-Q2](docs/0.%20ASSIGNMENT.md:41).
_Avoid_: số tiền vay, hạn mức

**Vùng mỏng**:
Tình trạng không tuần nào có **Thâm hụt thực tế**, nhưng có tuần số dư thấp hơn **Buffer an toàn**. Không phải lý do để vay [ASM §6.2-Forecast](docs/0.%20ASSIGNMENT.md:114), [§2-Q1](docs/0.%20ASSIGNMENT.md:40).
_Avoid_: thiếu hụt nhẹ, sắp thiếu

**Ngày chi trọng yếu**:
Ngày của khoản chi bắt buộc mà tiền tài trợ phải về kịp [ASM §AppC-S7](docs/0.%20ASSIGNMENT.md:259).
_Avoid_: deadline, hạn chót

**Thiếu hụt lệch thời gian**:
Khoảng thiếu sinh ra vì tiền chi đi trước tiền thu về, trong khi hoạt động vẫn có lãi gộp đủ bù chi phí vận hành [ASM §1](docs/0.%20ASSIGNMENT.md:28).
_Avoid_: thiếu vốn tạm thời

**Thiếu hụt cơ cấu**:
Khoảng thiếu sinh ra vì biên gộp không đủ bù chi phí vận hành. Vay chỉ kéo dài khoản lỗ [ASM §7-S3](docs/0.%20ASSIGNMENT.md:140), [§2-Q4](docs/0.%20ASSIGNMENT.md:43).
_Avoid_: lỗ, thiếu vốn dài hạn

## Tài trợ

**Nguồn tài trợ**:
Thứ một sản phẩm dựa vào để cấp tiền: hạn mức chưa dùng, khoản phải thu đã xác nhận, chi phí đơn hàng, chứng từ xuất khẩu, doanh thu sàn đang chờ hoặc giá trị tài sản [ASM §AppA-9](docs/0.%20ASSIGNMENT.md:213).
_Avoid_: tài sản bảo đảm (chỉ là một loại nguồn)

**Nguồn trả nợ**:
Một khoản tiền vào gọi tên được (khoản phải thu, đơn hàng, vụ mùa) kèm ngày thu, dùng để trả khoản tài trợ [ASM §6.2-Recommend](docs/0.%20ASSIGNMENT.md:116), [§AppC-N4](docs/0.%20ASSIGNMENT.md:270).
_Avoid_: dòng tiền trả nợ, khả năng trả nợ

**Kế hoạch trả nợ theo năm**:
Bảng giả định cho biết nếu trả dần số tiền của **Khuyến nghị** trong 2–5 năm thì mỗi năm phải trả bao nhiêu lãi, gốc và tổng cộng, so với **Dòng tiền tạo ra** năm đó. Có ba phương thức: gốc trả đều, niên kim cố định, gốc theo thỏa thuận. Chỉ để kiểm tra, không phải sản phẩm và không thay **Nguồn trả nợ** [ASM §2-Q3](docs/0.%20ASSIGNMENT.md:42), [§5.2](docs/0.%20ASSIGNMENT.md:89).
_Avoid_: lịch trả nợ của ngân hàng, xếp hạng rủi ro

**Dòng tiền tạo ra**:
Số tiền hoạt động kinh doanh để lại trong một năm sau khi trả lãi nợ hiện có, trước khoản vay mới và trước thuế [ASM §AppC-N3](docs/0.%20ASSIGNMENT.md:269).
_Avoid_: lợi nhuận, số dư

**Sản phẩm gắn giao dịch**:
Sản phẩm lấy chính một giao dịch làm **Nguồn tài trợ** thay cho tài sản cứng: tài trợ đơn hàng, bao thanh toán, chiết khấu chứng từ xuất khẩu, tài trợ chuỗi cung ứng [ASM §AppC-N5](docs/0.%20ASSIGNMENT.md:271).
_Avoid_: sản phẩm không tài sản bảo đảm, tín chấp

**Số tiền tài trợ được**:
Phần **Nhu cầu vốn** mà một sản phẩm cụ thể phủ được, không vượt trần sản phẩm và giá trị **Nguồn tài trợ** [ASM §6.2-Evaluate](docs/0.%20ASSIGNMENT.md:115).
_Avoid_: hạn mức, số tiền được duyệt

**Phương án VPBank**:
Sản phẩm VPBank đủ điều kiện gần nhất, hiển thị trong hồ sơ phạm vi thị trường khi sản phẩm xếp đầu không thuộc VPBank [ASM §6.3](docs/0.%20ASSIGNMENT.md:118).
_Avoid_: sản phẩm ưu tiên, sản phẩm đề xuất

**Đủ điều kiện**:
Trạng thái của một sản phẩm với một hồ sơ khi không vướng điều kiện nào trong 10 điều kiện Phụ lục A [ASM §AppA](docs/0.%20ASSIGNMENT.md:199), [§5.2](docs/0.%20ASSIGNMENT.md:89).
_Avoid_: phù hợp, được duyệt, được vay

**Khả thi**:
Sản phẩm **Đủ điều kiện** mà còn dùng được cho nhu cầu cụ thể này: tiền về kịp **Ngày chi trọng yếu**, kỳ hạn đủ tới ngày thu **Nguồn trả nợ**, và **Số tiền tài trợ được** đáng kể [ASM §6.2-Evaluate](docs/0.%20ASSIGNMENT.md:115), [§5.3](docs/0.%20ASSIGNMENT.md:93).
_Avoid_: phù hợp nhu cầu, khớp

**Phương án không vay**:
Cách xử lý khoảng thiếu mà không dùng sản phẩm tài trợ: vốn chủ, xin nhà cung cấp giãn hạn, thu nợ sớm hoặc xin khách ứng trước, dời hay cắt bớt khoản chi [ASM §5.1](docs/0.%20ASSIGNMENT.md:81), [§2-Q4](docs/0.%20ASSIGNMENT.md:43).
_Avoid_: phương án phi tín dụng, giải pháp thay thế

## Đầu ra

**Hồ sơ tư vấn vốn lưu động**:
Bộ đầu ra 6 phần Vona soạn cho một hồ sơ (sức khỏe tài chính, dòng tiền, nhu cầu vốn, điều kiện sản phẩm, vay hay không vay, **Khuyến nghị**), chờ **Duyệt của RM** trước khi tới khách. Không phải kết luận thẩm định [ASM §AppC-N12](docs/0.%20ASSIGNMENT.md:278), [§6.4-P1](docs/0.%20ASSIGNMENT.md:126).
_Avoid_: báo cáo tín dụng, đánh giá tín dụng, tờ trình

**Khuyến nghị**:
Kết luận tư vấn của Vona cho một hồ sơ, là phần cuối của **Hồ sơ tư vấn vốn lưu động**: vay hay không, bao nhiêu, khi nào, sản phẩm hay hành động nào, **Nguồn trả nợ**, rủi ro, giấy tờ. Chỉ là tư vấn, chưa phải quyết định tín dụng [ASM §6.2-Recommend](docs/0.%20ASSIGNMENT.md:116), [§6.4-P2](docs/0.%20ASSIGNMENT.md:127).
_Avoid_: phê duyệt, kết quả thẩm định, khuyến nghị tín dụng
