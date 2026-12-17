# D04. Use case và user story

Tài liệu này liệt kê các tương tác chính của MVP Biziness. Mỗi use case và user story có tiêu chí chấp nhận. Trong đó có hai ca "không nên vay" và bước chuyên viên VPBank duyệt lời tư vấn trước khi khách hàng thấy. Các ví dụ dùng hồ sơ mẫu trong bộ dữ liệu của đề bài; mọi con số do app tính, không tính tay. Dòng "Test tự động" cho biết tiêu chí đó được kiểm bằng test end-to-end chạy trên app thật.

## 1. Tác nhân

| Tác nhân | Màn chính |
| --- | --- |
| Chủ doanh nghiệp | Cho Bizziz đọc dữ liệu, Tổng quan, Dòng tiền, Phương án, Giấy tờ, Hỏi Bizziz |
| Kế toán | Kiểm số liệu, cùng các màn của chủ doanh nghiệp |
| Chuyên viên VPBank | Hàng đợi duyệt, Hồ sơ đang mở, Nhật ký |
| Vận hành | Tham số, Kiểm thử và bảo vệ, Dấu vết agent, Nhật ký |
| Bizziz | Chạy phân tích và soạn lời tư vấn; không có màn riêng |

## 2. Hồ sơ mẫu trong các ví dụ

| Hồ sơ | Tình huống | Nguồn |
| --- | --- | --- |
| Anh Minh | Sắp thiếu tiền, có nhiều cách vay | Tình huống 1 của đề bài |
| Chị Lan | Chỉ làm việc với VPBank | Tình huống 2 của đề bài |
| Anh Hùng | Lỗ kéo dài, định vay thêm | Tình huống 3 của đề bài |
| Chị Hoa | Đơn may cần vốn trước 23/12 | Tình huống 4 của đề bài |
| Anh Phong | Cần vốn cho một đơn đang lỗ | Ca biên đội thêm |
| Chị Thảo | Không thiếu tiền, có tuần sát mức nên giữ | Ca biên đội thêm |
| Cô Sáu | Hộ kinh doanh mới mở | Ca biên đội thêm |

<!-- trang mới -->

## 3. Use case

### UC-01 · Đồng ý chia sẻ dữ liệu

- **Tác nhân:** chủ doanh nghiệp.
- **Kích hoạt:** mở app lần đầu.
- **Luồng chính:** bật ba nguồn dữ liệu (CIC, tài khoản, hóa đơn) → bấm "Đồng ý và kết nối" → hệ thống ghi thời điểm và phạm vi đồng ý.
- **Luồng khác:** thiếu một nguồn thì nút bị khóa. Gọi đọc dữ liệu khi chưa đồng ý thì API từ chối (HTTP 403).
- **Tiêu chí chấp nhận:** có bản ghi đồng ý kèm giờ; trước đó không màn nào hiện số liệu.
- **Test tự động:** có.

### UC-02 · Kiểm số liệu và chạy phân tích

- **Tác nhân:** kế toán.
- **Kích hoạt:** chủ doanh nghiệp đã đồng ý.
- **Luồng chính:** xem 7 số liệu kèm nguồn → nhập ngày nộp hồ sơ dự kiến (không bắt buộc) → chạy → màn "Bizziz đang phân tích" hiện tiến độ từng bước.
- **Luồng khác:** thấy số sai thì ghi chú gửi chuyên viên; phân tích vẫn chạy.
- **Tiêu chí chấp nhận:** chỉ chạy được khi hồ sơ đã có đồng ý hoặc vừa bị chuyên viên trả lại; trạng thái khác thì API từ chối (HTTP 409).
- **Giải quyết:** không biết thiếu bao nhiêu, từ khi nào.

### UC-03 · Xem sức khỏe dòng tiền

- **Tác nhân:** chủ doanh nghiệp.
- **Kích hoạt:** phân tích xong.
- **Luồng chính:** Tổng quan cho biết số dư và tuần có thể bắt đầu thiếu tiền. Dòng tiền vẽ 26 tuần, mức nên giữ vẽ riêng.
- **Luồng khác:** không thiếu tiền; hoặc không tuần nào âm nhưng có tuần dưới mức nên giữ (chị Thảo).
- **Tiêu chí chấp nhận:** hồ sơ anh Minh hiện "Có thể thiếu tiền từ tuần 24/12" và số dư thấp nhất −4,96 tỷ; chưa hiện phương án vay.
- **Giải quyết:** biết thiếu tiền quá muộn; không biết thiếu bao nhiêu, từ khi nào.
- **Test tự động:** có.

### UC-04 · Chuyên viên duyệt hoặc trả lại lời tư vấn

- **Tác nhân:** chuyên viên VPBank.
- **Kích hoạt:** có hồ sơ chờ duyệt.
- **Luồng chính:** mở hàng đợi → mở hồ sơ: dòng tiền, khuyến nghị, các phương án bị loại kèm lý do, giấy tờ, phần "Khách sẽ thấy" → bấm "Duyệt lời tư vấn".
- **Luồng khác:** trả lại thì bắt buộc ghi lý do (thiếu lý do thì HTTP 422); Bizziz chạy lại và hồ sơ quay về hàng đợi. Duyệt theo bản cũ thì HTTP 409.
- **Tiêu chí chấp nhận:** mọi quyết định vào nhật ký; chuyên viên không sửa được con số.
- **Giải quyết:** RM tốn công gom số liệu và phân tích dòng tiền bằng tay.
- **Test tự động:** có.

### UC-05 · Xem phương án vay và giấy tờ

- **Tác nhân:** chủ doanh nghiệp.
- **Kích hoạt:** chuyên viên đã duyệt lời tư vấn loại "Vay" hoặc "Vay một phần".
- **Luồng chính:** màn Phương án cho biết số tiền, khi nào tiền về, chi phí, lãi suất (ghi rõ là số minh họa), nguồn trả nợ, hạn nộp hồ sơ, phương án của VPBank → màn Giấy tờ là danh sách cần chuẩn bị, đánh dấu được "Đã có rồi".
- **Luồng khác:** nộp hồ sơ muộn thì chỉ vay được một phần, phần còn lại xử lý bằng cách không vay (chị Hoa nộp ngày 15/12).
- **Tiêu chí chấp nhận:** hồ sơ anh Minh: 5,31 tỷ, nộp trước 15/12/2026 cho khoản chi ngày 25/12/2026, có so với phương án VPBank. Hồ sơ chị Hoa: 3,89 tỷ, trả nợ bằng đơn hàng đã ký.
- **Giải quyết:** khó so sánh các phương án; không biết cần giấy tờ gì; tiền về sau ngày phải chi; tờ trình chưa rõ nguồn trả nợ.
- **Test tự động:** có.

### UC-06 · Được khuyên chưa nên vay

- **Tác nhân:** chủ doanh nghiệp.
- **Kích hoạt:** bước kiểm "có nên vay không" chặn khoản vay.
- **Luồng chính:** màn Phương án hiện "Chưa nên vay lúc này" kèm lý do → kế hoạch từng bước để xoay tiền không cần vay, mỗi bước "Đánh dấu đã làm".
- **Luồng khác:** đơn hàng cần vốn đang lỗ (anh Phong); hộ kinh doanh chưa có nguồn trả nợ (cô Sáu).
- **Tiêu chí chấp nhận:** hồ sơ anh Hùng có lời tư vấn "Chưa nên vay", không sản phẩm nào được xếp đầu; chuyên viên vẫn thấy danh sách sản phẩm đủ điều kiện.
- **Giải quyết:** không biết có nên vay không.
- **Test tự động:** có.

### UC-07 · Hỏi Bizziz

- **Tác nhân:** chủ doanh nghiệp, kế toán.
- **Kích hoạt:** gõ câu hỏi hoặc bấm câu hỏi gợi ý.
- **Luồng chính:** Bizziz trả lời tối đa 3 câu, chỉ dùng con số hệ thống đã tính, kèm mục "Số đã dùng" bấm xem được nguồn.
- **Luồng khác:** hỏi về phương án trước khi chuyên viên duyệt thì Bizziz nói đang chờ chuyên viên. Câu hỏi ngoài phạm vi hoặc câu cài lệnh thì Bizziz từ chối lịch sự. Mô hình AI lỗi thì dùng câu trả lời mẫu.
- **Tiêu chí chấp nhận:** trước khi chuyên viên duyệt, câu trả lời không nêu sản phẩm hay số tiền đề xuất.
- **Test tự động:** có.

### UC-08 · Đổi tham số phương pháp

- **Tác nhân:** vận hành.
- **Kích hoạt:** muốn thử một giá trị tham số khác.
- **Luồng chính:** chọn giá trị mới → xem kết quả của 7 hồ sơ mẫu thay đổi ra sao → bấm "Khôi phục mặc định" khi xong.
- **Luồng khác:** giá trị ngoài khoảng cho phép thì bị từ chối (HTTP 422).
- **Tiêu chí chấp nhận:** lời tư vấn đã duyệt không đổi theo, vì mỗi lượt phân tích giữ nguyên tham số lúc chạy.

<!-- trang mới -->

## 4. User story

### US-01 · Biết trước có thiếu tiền không

Là chủ doanh nghiệp, tôi muốn biết trước tuần nào số dư âm, để kịp chuẩn bị trước ngày phải chi.

- **Given** hồ sơ anh Minh đã đồng ý chia sẻ dữ liệu và kế toán đã chạy phân tích
- **When** chủ doanh nghiệp mở Tổng quan
- **Then** thấy "Có thể thiếu tiền từ tuần 24/12" và số dư thấp nhất −4,96 tỷ, chưa thấy phương án vay

### US-02 · Tách khoản thiếu thật khỏi mức nên giữ

Là kế toán, tôi muốn thấy khoản thiếu thật và mức nên giữ là hai số riêng, để không vay quá tay.

- **Given** hồ sơ chị Thảo không tuần nào âm nhưng có tuần dưới mức nên giữ
- **When** mở Dòng tiền
- **Then** thấy "Không cần" ở số tiền cần chuẩn bị, lời tư vấn là "Chưa cần vay", không đề xuất khoản vay nào

### US-03 · Chỉ nhận lời tư vấn đã được chuyên viên xem lại

Là chủ doanh nghiệp, tôi chỉ nhận lời tư vấn đã có người của ngân hàng xem lại.

- **Given** hồ sơ chị Lan đã phân tích xong, chuyên viên chưa duyệt
- **When** chủ doanh nghiệp mở Phương án, hoặc gọi API lấy lời tư vấn
- **Then** thấy màn "Chuyên viên VPBank đang xem lại lời tư vấn", còn API trả HTTP 423

### US-04 · Trả lại hồ sơ phải có lý do

Là chuyên viên VPBank, tôi muốn trả hồ sơ kèm lý do, để Bizziz chạy lại và tôi duyệt bản mới.

- **Given** hồ sơ anh Minh đang chờ duyệt
- **When** chuyên viên bấm trả lại mà để trống lý do
- **Then** bị chặn ngay trên màn hình, và API trả HTTP 422
- **And** khi đã có lý do, Bizziz chạy lượt mới; duyệt theo lượt cũ thì API trả HTTP 409

### US-05 · Không nên vay khi vay chỉ để bù lỗ

Là chủ doanh nghiệp đang lỗ, tôi muốn được nói thẳng khi vay không giải quyết được vấn đề, và được chỉ cách khác.

- **Given** hồ sơ anh Hùng có lãi gộp 15,2% doanh thu, thấp hơn chi phí vận hành bằng 25,1% doanh thu; số dư không trở lại dương trong 26 tuần
- **When** chuyên viên duyệt lời tư vấn và chủ doanh nghiệp mở Phương án
- **Then** thấy "Chưa nên vay lúc này", lý do "Bán hàng đang lỗ sau chi phí", và kế hoạch "Xoay tiền không cần vay"

### US-06 · Không vay để làm một đơn hàng lỗ

Là chủ xưởng may, tôi muốn được cảnh báo khi đơn hàng cần vốn có chi phí cao hơn giá trị đơn.

- **Given** hồ sơ anh Phong có đơn hàng mà chi phí làm đơn lớn hơn giá trị đơn, dù vẫn đủ điều kiện sản phẩm
- **When** Bizziz phân tích xong và chuyên viên duyệt
- **Then** lời tư vấn là "Chưa nên vay", lý do "Đơn hàng cần vốn đang lỗ", kèm câu "Vay để làm đơn chỉ làm lỗ thêm."

### US-07 · Biết hạn nộp hồ sơ để tiền về kịp

Là chủ doanh nghiệp, tôi muốn biết ngày nộp hồ sơ muộn nhất để tiền về trước khoản chi lớn.

- **Given** hồ sơ chị Hoa có khoản chi lớn ngày 23/12/2026
- **When** chủ doanh nghiệp xem Phương án sau khi chuyên viên duyệt
- **Then** thấy câu "Nộp hồ sơ trước …, để tiền về trước khoản chi lớn 23/12/2026."
- **And** nếu kế toán nhập ngày nộp 15/12/2026, lời tư vấn chuyển thành vay một phần 2 tỷ, còn 1,89 tỷ xử lý bằng cách không vay

### US-08 · So với phương án của VPBank

Là chủ doanh nghiệp xem khoản vay trên cả thị trường, tôi muốn thấy phương án VPBank gần nhất được so công bằng với lựa chọn đứng đầu.

- **Given** hồ sơ anh Minh có lựa chọn đứng đầu là một sản phẩm của MB
- **When** chủ doanh nghiệp xem Phương án
- **Then** thấy khối "So với gói của VPBank", và lựa chọn đứng đầu rẻ hơn khoảng 38 triệu

### US-09 · Hỏi con số này từ đâu ra

Là kế toán, tôi muốn bấm vào một con số để xem dữ liệu gốc và phép tính đã tạo ra nó.

- **Given** bất kỳ màn nào của khách hàng có con số gạch chân chấm
- **When** bấm vào con số
- **Then** thấy nguồn và cách tính; câu trả lời của Hỏi Bizziz cũng liệt kê "Số đã dùng"

<!-- trang mới -->

## 5. Truy vết từ vấn đề tới use case và user story

| Vấn đề hoặc yêu cầu | Use case | User story |
| --- | --- | --- |
| Biết thiếu tiền quá muộn, khi đã sát ngày phải chi | UC-03 | US-01 |
| Không biết thiếu bao nhiêu, từ khi nào, trong bao lâu | UC-02, UC-03 | US-02 |
| Khó so sánh chi phí, tốc độ và điều kiện của các phương án | UC-05 | |
| Không biết có nên vay không, dễ vay để bù lỗ | UC-06 | US-05, US-06 |
| Không biết sản phẩm nào cần giấy tờ gì | UC-05 | |
| Chọn được khoản rẻ nhưng tiền về sau ngày phải chi | UC-05 | US-07 |
| RM tốn công gom số liệu và phân tích dòng tiền bằng tay | UC-04 | US-04 |
| RM hay chỉ chào khoản vay cần tài sản bảo đảm | | US-08 |
| Tờ trình chưa nêu rõ nguồn trả nợ | UC-05 | |
| Chỉ đọc dữ liệu khi chủ doanh nghiệp đồng ý | UC-01 | |
| Chuyên viên VPBank duyệt lời tư vấn trước khi khách thấy | UC-04 | US-03, US-04 |
| Con số nào cũng truy được nguồn | UC-07 | US-09 |
| Tham số phương pháp công khai, đổi được | UC-08 | |
