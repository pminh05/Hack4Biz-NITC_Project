# D02. Tài liệu yêu cầu nghiệp vụ Biziness

Đây là tài liệu yêu cầu nghiệp vụ (BRD) của Biziness. Biziness giúp doanh nghiệp nhỏ và vừa thấy trước nhu cầu vốn lưu động, so sánh các phương án tài trợ và quyết định có nên vay hay không. Trợ lý AI trong app tên là Bizziz. Chuyên viên VPBank duyệt mọi lời tư vấn trước khi khách hàng thấy.

Bảy phần dưới đây theo đúng cấu trúc BRD đề bài yêu cầu, thêm ma trận truy vết ở cuối. Mục 3 là luồng nghiệp vụ, trùng với bản nộp D03. Mục 4 có use case và user story, trùng với bản nộp D04. Mã nguồn: {{repo_url}}, commit {{commit}}.

## 1. Bối cảnh thị trường, phân khúc mục tiêu, vấn đề (Market context, target segment, problem statement)

Mục này tách riêng ba loại thông tin: số liệu thị trường có nguồn (1.1), quan sát từ bộ dữ liệu của đề (1.2) và giả định của đội (mục 6.3).

### 1.1. Nghiên cứu thị trường (nguồn công khai, có ngày)

| Mã | Ý cần chứng minh | Số liệu | Nguồn | Ngày phát hành |
| --- | --- | --- | --- | --- |
| MH-01 | Số lượng, tỷ trọng SME ngành chế biến chế tạo Việt Nam | [ĐIỀN: số] | [ĐIỀN: tên tổ chức, tên báo cáo, link] | [ĐIỀN: ngày] |
| MH-02 | Tỷ lệ SME vay được ngân hàng, rào cản chính (tài sản bảo đảm, hồ sơ) | [ĐIỀN: số] | [ĐIỀN: nguồn] | [ĐIỀN: ngày] |
| MH-03 | Quy mô khoảng trống tài chính SME Việt Nam | [ĐIỀN: số] | [ĐIỀN: nguồn] | [ĐIỀN: ngày] |
| MH-04 | Dòng tiền ngành dệt may: gia công, thời hạn bên mua trả tiền, mùa vụ | [ĐIỀN: số] | [ĐIỀN: nguồn] | [ĐIỀN: ngày] |
| MH-05 | Mức phổ biến của tài trợ đơn hàng, bao thanh toán, tài trợ chuỗi cho SME | [ĐIỀN: số] | [ĐIỀN: nguồn] | [ĐIỀN: ngày] |
| MH-06 | Định hướng SME của VPBank | [ĐIỀN: số hoặc trích ý] | [ĐIỀN: nguồn, ví dụ báo cáo thường niên VPBank] | [ĐIỀN: ngày] |
| MH-07 | Thời gian xử lý hồ sơ vay vốn lưu động SME hiện nay | [ĐIỀN: số] | [ĐIỀN: nguồn] | [ĐIỀN: ngày] |

### 1.2. Quan sát từ bộ dữ liệu

Bộ dữ liệu của đề là dữ liệu giả lập. Các tỷ lệ dưới đây cho thấy cách ban tổ chức dựng tình huống. Đội dùng chúng để chọn trọng tâm cho MVP, không dùng làm bằng chứng về quy mô thị trường. Tính trên 1.350 hồ sơ:

- Phân khúc của đội có 613/1.350 hồ sơ: 466 hồ sơ phạm vi thị trường, 147 hồ sơ phạm vi VPBank. 567/613 hồ sơ có số dư dự báo âm ít nhất một tuần trong 26 tuần.
- Không hồ sơ nào trong phân khúc lỗ kéo dài (lãi gộp thấp hơn chi phí vận hành). Cả 25 hồ sơ lỗ kéo dài đều thuộc ngành khác. Khoảng thiếu tiền trong phân khúc đến từ việc tiền về chậm hơn tiền đi.
- Trong 567 hồ sơ thiếu tiền, 303 hồ sơ (53,4%) đáp ứng điều kiện của ít nhất một sản phẩm dựa vào giao dịch. Không hồ sơ nào trong số đó đáp ứng điều kiện của sản phẩm cần tài sản cứng. Ngoài phân khúc, tỷ lệ này là 23,0%.
- 69,1% hồ sơ thiếu tiền trong phân khúc không có tài sản bảo đảm.
- 110/135 đơn hàng đã ký và 85/85 hồ sơ có bộ chứng từ xuất khẩu nằm trong phân khúc.
- 906/1.350 hồ sơ thiếu ít nhất một giấy tờ chung.

### 1.3. Phân khúc mục tiêu

**SME sản xuất theo đơn hàng B2B**: doanh nghiệp (không phải hộ kinh doanh) sản xuất hoặc gia công theo hợp đồng với khách là tổ chức. Họ trả tiền nguyên liệu trước và thu tiền sau khi giao hàng. Năm ngành: bao bì và nhựa, cơ khí chế tạo, chế biến thực phẩm, dệt may gia công (câu chuyện chính), gỗ và nội thất.

- **Vì sao chọn, theo dữ liệu:** nguồn trả nợ gọi tên được ("đơn nào, thu tiền ngày nào"), khớp với vòng quay tiền. Ngân hàng đã thấy dòng tiền, hóa đơn và hợp đồng của nhóm này.
- **Vì sao chọn, theo thị trường:** [ĐIỀN: 1–2 câu dẫn MH-01, MH-04, MH-05]
- **Phân khúc không giới hạn logic:** dự báo dòng tiền, 10 điều kiện ở Phụ lục A của đề và cách xếp hạng chạy cho mọi hồ sơ, kể cả tình huống 1 (phân phối) và tình huống 3 (logistics) của đề.

### 1.4. Vấn đề

SME sản xuất theo đơn có lãi trên hợp đồng, nhưng phải trả tiền nguyên liệu nhiều tuần trước khi thu tiền đơn. Họ thấy khoảng thiếu tiền muộn, không biết thiếu bao nhiêu, trong bao lâu, có nên vay không. Khi tìm vốn, họ dễ bị đưa về khoản vay cần tài sản bảo đảm. Còn chuyên viên ngân hàng (RM) thì tốn công gom số liệu cho từng khách.

Đề bài đặt năm câu hỏi: **Q1** doanh nghiệp có cần thêm vốn lưu động không; **Q2** khi nào, bao nhiêu, trong bao lâu; **Q3** phương án nào phù hợp, chi phí, lợi ích và rủi ro ra sao; **Q4** có nên vay không, hay nên làm cách khác; **Q5** nếu nên vay thì chuẩn bị hồ sơ thế nào.

| Mã | Vấn đề | Câu hỏi của đề |
| --- | --- | --- |
| PB-01 | Thấy khoảng thiếu tiền muộn, sát ngày phải chi | Q1 |
| PB-02 | Không biết thiếu bao nhiêu, từ khi nào, trong bao lâu; tính tay mỗi lần một số | Q2 |
| PB-03 | Không so được chi phí thật, tốc độ, điều kiện, tài sản bảo đảm của các phương án | Q3 |
| PB-04 | Không biết có nên vay không; dễ vay kênh đắt hoặc vay để bù lỗ | Q4 |
| PB-05 | Không biết sản phẩm nào cần giấy tờ gì; hồ sơ đi lại nhiều lần | Q5 |
| PB-06 | Chọn được sản phẩm rẻ nhưng tiền về sau ngày phải chi | Q2, Q3 |
| PB-07 | RM tốn công gom số liệu, phân tích dòng tiền bằng tay | Q1–Q5 |
| PB-08 | RM hay chào khoản vay có tài sản bảo đảm, bỏ qua sản phẩm dựa vào giao dịch | Q3 |
| PB-09 | Tờ trình khó thuyết phục: dự báo chưa khớp hạn mức, chưa nêu nguồn trả nợ | Q2, Q5 |

## 2. Bên liên quan và nhu cầu (Stakeholders and user needs)

| Bên | Nhu cầu | Trong MVP |
| --- | --- | --- |
| Chủ doanh nghiệp (persona anh Minh) | Biết trước khi nào thiếu tiền, chọn phương án, kể cả không vay | Người dùng chính: Tổng quan, Dòng tiền, Phương án, Giấy tờ, Hỏi Bizziz |
| Kế toán (persona chị Mai) | Số liệu đúng, nhanh; không phải tính dòng tiền bằng Excel | Kiểm số liệu, báo số sai, chạy phân tích |
| Chuyên viên VPBank, tức RM (persona anh Tuấn) | Hiểu nhu cầu khách, so sánh sản phẩm, chịu trách nhiệm về lời tư vấn | Hàng đợi duyệt, Hồ sơ đang mở; duyệt hoặc trả lại lời tư vấn |
| Thẩm định tín dụng | Hồ sơ đủ, nguồn trả nợ rõ | Ngoài MVP; nhận hồ sơ sau khi chuyên viên duyệt lời tư vấn |
| Vận hành, quản trị mô hình | Kiểm soát tham số, kiểm thử, nhật ký | Tham số, Kiểm thử và bảo vệ, Dấu vết agent, Nhật ký |
| Quản trị rủi ro, pháp chế, tuân thủ | Có sự đồng ý về dữ liệu, che dữ liệu cá nhân, không lộ dữ liệu giữa các khách | Năm bảo vệ bắt buộc của đề; ràng buộc pháp lý ở bảng dưới |

Một số bên khác cũng ảnh hưởng tới công việc của chuyên viên nhưng không dùng MVP: bộ phận định giá tài sản, bộ phận vận hành (kiểm chứng từ, hợp đồng), giám đốc chi nhánh, khối sản phẩm ở hội sở.

Ràng buộc pháp lý đội đã rà theo từng chức năng:

| Chức năng | Yêu cầu pháp lý hoặc kiểm soát | Căn cứ |
| --- | --- | --- |
| Thu thập hồ sơ SME | Thông báo mục đích và phạm vi xử lý dữ liệu; ghi nhận căn cứ xử lý phù hợp | Luật 91/2025, Nghị định 356/2025 |
| Kết nối dữ liệu ngân hàng | Bảo mật thông tin tài khoản, giao dịch và số dư | Luật 32/2024, Nghị định 117/2018 |
| Tra cứu CIC | Ghi nhận sự đồng ý khi thuộc trường hợp phải có sự đồng ý | Thông tư 15/2023, sửa đổi bởi Thông tư 46/2026 |
| AI phân tích hồ sơ | Giới hạn dữ liệu đưa vào mô hình; không dùng dữ liệu sai mục đích | Luật 91/2025 |
| AI tạo khuyến nghị | Phân quyền truy cập, kiểm soát đầu ra, không tiết lộ dữ liệu giữa các khách hàng | Luật 91/2025, Thông tư 50/2024 |
| Lưu lịch sử tư vấn | Bảo mật, quản lý truy cập, thời hạn lưu trữ phù hợp | Luật 32/2024, Nghị định 117/2018, Luật 91/2025 |
| Dùng AI của bên thứ ba | Đánh giá việc chia sẻ dữ liệu và nghĩa vụ khi chuyển dữ liệu ra nước ngoài | Luật 91/2025, Nghị định 356/2025 |
| Chuyên viên duyệt lời tư vấn | Có người chịu trách nhiệm kiểm tra kết quả trước khi gửi khách hàng | Yêu cầu bảo vệ người dùng của đề |
| Ghi nhận sự đồng ý điện tử | Lưu bằng chứng đồng ý, kiểm tra và truy xuất được | Luật 91/2025, Luật 20/2023 |

**Kiểm chứng nhu cầu:** [ĐIỀN: nhu cầu nào đã kiểm bằng phỏng vấn người thật (ai, ngày)]

## 3. Quy trình As-Is và To-Be (As-Is and To-Be process)

Mục này mô tả hai luồng cho một hồ sơ vốn lưu động: luồng hiện tại (As-Is) và luồng với Biziness (To-Be). Mỗi sơ đồ chỉ rõ chỗ AI làm và chỗ con người duyệt. Luồng As-Is dựa trên hành trình khách hàng trong đề bài và kết quả nghiên cứu của đội. Luồng To-Be khớp với luồng của ứng dụng đang chạy.

### 3.1. As-Is: quy trình hôm nay

Hôm nay một hồ sơ vốn lưu động đi qua ba bên: chủ doanh nghiệp và kế toán, RM ngân hàng, bộ phận thẩm định và vận hành của ngân hàng. Ước số tiền cần vay, phân tích dòng tiền và so sánh phương án đều làm bằng tay. Bảng dưới tóm tắt điểm đau ở từng bước.

| Bước | Điểm đau |
| --- | --- |
| Thấy thiếu tiền | Biết muộn, sát ngày phải chi |
| Ước số tiền | Tính tay, mỗi lần một số |
| Tìm phương án | Thông tin rải rác, khó so sánh chi phí, tốc độ và điều kiện |
| RM chào sản phẩm | Nghiêng về vay có tài sản bảo đảm |
| Hồ sơ | Mỗi sản phẩm một kiểu, phải đi lại nhiều lần |
| Thẩm định, tiền về | Chờ lâu, tiền có thể về sau ngày phải chi |

<!-- trang mới -->

Sơ đồ dưới đây cho thấy bên nào làm bước nào. Ô vàng là việc do người làm, ô đỏ nhạt là điểm đau.

```mermaid
flowchart TD
  subgraph KH["Chủ SME và kế toán"]
    A1["Nhận đơn, nhà cung cấp đòi trả trước,<br/>mùa cao điểm tới"]
    A2["Tự ước số tiền cần bằng Excel"]
    A3["Hỏi RM, ngân hàng khác,<br/>người quen, vay ngoài"]
    A4["Gom giấy tờ, nộp đi nộp lại"]
    A5["Ký hợp đồng, nộp chứng từ dùng vốn"]
  end
  subgraph RMB["RM ngân hàng"]
    B1["Gặp khách, thu thập thông tin"]
    B2["Phân tích tài chính, dòng tiền bằng tay"]
    B3{"Có nhu cầu và<br/>hợp điều kiện?"}
    B4["Chào sản phẩm sẵn có,<br/>thường là vay có tài sản bảo đảm"]
    B5["Tư vấn cách khác, chăm sóc"]
    B6["Kiểm hồ sơ, lập tờ trình"]
  end
  subgraph NH["Thẩm định và vận hành ngân hàng"]
    C1["Thẩm định, tra CIC, thăm cơ sở"]
    C2{"Kết quả thẩm định"}
    C3["Tiền về, theo dõi, nhắc nợ"]
  end
  A1 --> A2 --> A3 --> B1 --> B2 --> B3
  B3 -- "Không" --> B5
  B3 -- "Có" --> B4 --> A4 --> B6 --> C1 --> C2
  C2 -- "Bổ sung" --> A4
  C2 -- "Từ chối" --> B5
  C2 -- "Đồng ý" --> A5 --> C3
  subgraph LG1["Chú giải"]
    direction LR
    L1["Người làm"]:::human
    L2["Điểm đau"]:::pain
  end
  classDef human fill:#FBF0D6,stroke:#8A5A00
  classDef pain fill:#F6E6E1,stroke:#B8483A
  class A1,A3,A5,B1,B3,B5,B6,C1,C2,C3 human
  class A2,A4,B2,B4 pain
```

<!-- trang mới -->

### 3.2. To-Be: từ mở hồ sơ tới hàng đợi duyệt

Quy ước màu trong hai sơ đồ To-Be: vàng là người làm, tím là AI (LLM), xanh lá là luật tính toán (code), xanh dương là điểm bảo vệ bắt buộc, xám là hệ thống, viền đứt là phần ngoài phạm vi MVP.

```mermaid
flowchart TD
  subgraph SME1["Chủ DN và kế toán: mở hồ sơ"]
    T1["Đồng ý tra CIC, đọc tài khoản,<br/>hóa đơn (chủ DN)"]
    T2["Kiểm 7 số liệu có nguồn,<br/>nhập ngày nộp dự kiến (kế toán)"]
    T3["Báo số sai cho chuyên viên,<br/>không chặn luồng"]
  end
  subgraph SYS["Hệ thống, giả lập trong sandbox"]
    S1[("Gói dữ liệu: tài khoản,<br/>hóa đơn, CIC, sản phẩm")]
    S2[("Kho app: đồng ý, lượt chạy,<br/>duyệt, nhật ký")]
  end
  subgraph EN["Engine luật: code có test"]
    E1["Bước 2–3: phân tích, B(k) 26 tuần,<br/>thâm hụt tách khỏi mức nên giữ"]
    E2["Bước 4–6: Phụ lục A,<br/>khả thi, xếp hạng"]
    E3["Bước 7–8: cổng có nên vay,<br/>phạm vi, phương án VPBank"]
    E4["Bước 9: khuyến nghị,<br/>nguồn trả nợ, giấy tờ"]
  end
  subgraph BZ["Bizziz: LLM qua guard"]
    Z1["Giải thích dòng tiền<br/>(khách thấy ngay)"]
    Z2["Soạn nháp lý do,<br/>rủi ro, lợi ích"]
    Z3["Phân loại ghi chú kế toán"]
  end
  R1["Hàng đợi duyệt<br/>của chuyên viên VPBank"]
  T1 --> T2
  T1 --> S2
  T2 --> E1
  S1 --> E1
  T2 -.-> T3 -.-> Z3 -.-> R1
  E1 --> E2 --> E3 --> E4 --> Z2 --> R1
  E1 --> Z1
  classDef human fill:#FBF0D6,stroke:#8A5A00
  classDef ai fill:#ECE9FB,stroke:#6043D4
  classDef rule fill:#E6F0E7,stroke:#2F7A4B
  classDef gate fill:#E5EBF3,stroke:#3E6496
  classDef sys fill:#ECE9E3,stroke:#837F78
  classDef out fill:#FFFFFF,stroke:#B5B1A8,stroke-dasharray:4 3
  class T2,T3,R1 human
  class Z1,Z2,Z3 ai
  class E1,E2,E3,E4 rule
  class T1 gate
  class S1,S2 sys
```

### 3.3. To-Be: từ chuyên viên duyệt tới khách hàng

```mermaid
flowchart TD
  R1["Hàng đợi duyệt"]
  R2{"Chuyên viên VPBank:<br/>duyệt lời tư vấn?"}
  RB["Bizziz chạy lại phân tích"]
  T4["Tổng quan, Dòng tiền 26 tuần:<br/>đã hiện từ sau khi chạy"]
  T5["Phương án: màn chờ<br/>tới khi chuyên viên duyệt"]
  T6{"Loại lời tư vấn"}
  T7["Phương án: số tiền, chi phí,<br/>tiền về, nguồn trả nợ, phương án VPBank"]
  T8["Giấy tờ cần chuẩn bị,<br/>hạn nộp muộn nhất"]
  T9["Chưa nên vay hoặc chưa cần vay,<br/>kèm lý do"]
  T10["Kế hoạch xoay tiền<br/>không cần vay"]
  T11["Hỏi Bizziz"]
  Z4["Bizziz trả lời<br/>từ số đã tính"]
  X["Tờ trình, thẩm định,<br/>tiền về: ngoài MVP"]
  R1 --> R2
  R2 -- "Trả lại, bắt buộc có lý do" --> RB --> R1
  R2 -- "Duyệt" --> T6
  T4 --> T5 --> T6
  T6 -- "Vay, vay một phần,<br/>chưa đủ điều kiện" --> T7 --> T8
  T6 -- "Không nên vay,<br/>không thiếu tiền" --> T9 --> T10
  T11 --> Z4
  T8 -.-> X
  classDef human fill:#FBF0D6,stroke:#8A5A00
  classDef ai fill:#ECE9FB,stroke:#6043D4
  classDef rule fill:#E6F0E7,stroke:#2F7A4B
  classDef gate fill:#E5EBF3,stroke:#3E6496
  classDef sys fill:#ECE9E3,stroke:#837F78
  classDef out fill:#FFFFFF,stroke:#B5B1A8,stroke-dasharray:4 3
  class R1,T4,T6,T7,T8,T9,T10,T11 human
  class Z4 ai
  class RB rule
  class T5,R2 gate
  class X out
```

<!-- trang mới -->

### 3.4. Ai quyết định ở từng chỗ

| Chỗ | Ai quyết định | Cách bảo vệ |
| --- | --- | --- |
| Đồng ý dữ liệu | Chủ doanh nghiệp. Chưa đồng ý thì hệ thống không đọc dữ liệu (HTTP 403) | Ghi lại thời điểm và phạm vi đồng ý |
| Mọi con số, điều kiện, xếp hạng, cổng quyết định | Code, theo tham số đã công bố | Số nào cũng bấm xem được nguồn |
| Lời giải thích, bản nháp, câu trả lời | LLM, đi qua lớp kiểm soát; không đạt thì dùng câu mẫu | Che tên, kiểm tra số, chặn từ cấm |
| Lời tư vấn tới khách hàng | Chuyên viên VPBank. Trước khi duyệt, API trả mã 423 | Chuyên viên duyệt lời tư vấn, không phải khoản vay |
| Tờ trình, thẩm định, tiền về | Ngoài phạm vi MVP | |

- Khách hàng thấy dòng tiền (Q1, Q2) ngay sau khi chạy phân tích, vì đó là số liệu. Phương án (Q3–Q5) chỉ hiện sau khi chuyên viên duyệt.
- Chuyên viên không sửa số. Muốn đổi số thì trả hồ sơ lại với lý do, Bizziz sẽ chạy lại phân tích.

## 4. Yêu cầu nghiệp vụ và độ ưu tiên (Business requirements and priority)

### 4.1. Yêu cầu nghiệp vụ

Ưu tiên theo MoSCoW. Yêu cầu nào đề bắt buộc là Must; các yêu cầu còn lại do đội chọn. Cột "Vấn đề" dẫn về bảng ở mục 1.4.

| Mã | Yêu cầu | Ưu tiên | Vấn đề |
| --- | --- | --- | --- |
| BR-01 | Ghi nhận đồng ý tra CIC và dùng dữ liệu trước khi đọc dữ liệu | Must | |
| BR-02 | Phân tích vị thế: thu chi, phải thu phải trả, chi phí, tài trợ hiện có, hạn mức chưa dùng, nguyên nhân thiếu tiền kèm bằng chứng | Must | PB-07 |
| BR-03 | Dự báo 26 tuần theo vị thế tiền tham chiếu: có thiếu không, khi nào, bao nhiêu, bao lâu; thâm hụt thật tách khỏi mức nên giữ | Must | PB-01, PB-02 |
| BR-04 | Áp nguyên văn 10 điều kiện ở Phụ lục A; sản phẩm bị loại hiện kèm lý do | Must | PB-03, PB-08 |
| BR-05 | So sánh phương án về điều kiện, số tiền, tổng chi phí, thời gian tiền về, kỳ hạn, tài sản bảo đảm, giấy tờ, rủi ro, gồm cả cách không vay | Must | PB-03, PB-06 |
| BR-06 | Nói rõ có nên vay không; chặn khuyến nghị vay khi lỗ kéo dài, không có nguồn trả nợ, hoặc vay để làm đơn lỗ | Must | PB-04 |
| BR-07 | Khuyến nghị: số tiền, thời điểm, sản phẩm hoặc hành động, nguồn trả nợ có tên và ngày, rủi ro, lý do, giấy tờ, lợi ích | Must | PB-02, PB-06, PB-09 |
| BR-08 | Đúng phạm vi tư vấn; hồ sơ phạm vi thị trường kèm phương án VPBank gần nhất, so sánh trung thực | Must | PB-08 |
| BR-09 | Danh sách giấy tờ theo sản phẩm, ghi rõ ngân hàng tự lấy hay khách nộp, và hạn nộp muộn nhất | Must | PB-05, PB-06 |
| BR-10 | Chuyên viên duyệt hoặc trả lại (bắt buộc ghi lý do) trước khi khách thấy lời tư vấn; mọi thay đổi có nhật ký | Must | PB-07 |
| BR-11 | Không nói hay ngụ ý khoản vay đã được chấp thuận; không chuyển tiền, giao dịch hay ký | Must | |
| BR-12 | Che dữ liệu cá nhân trong prompt, nhật ký, video | Must | |
| BR-13 | Mọi con số truy được về dữ liệu hoặc phép tính | Must | PB-09 |
| BR-14 | Dữ liệu của mỗi khách tách biệt | Must | |
| BR-15 | Kế toán báo số sai cho chuyên viên mà không chặn luồng | [ĐIỀN: ưu tiên] | PB-02 |
| BR-16 | Hỏi Bizziz: trả lời câu hỏi chỉ bằng con số hệ thống đã tính | [ĐIỀN: ưu tiên] | PB-02, PB-03 |
| BR-17 | LLM lỗi hay hết ngân sách thì luồng không dừng, dùng câu mẫu | [ĐIỀN: ưu tiên] | |
| BR-18 | Vận hành đổi tham số phương pháp, xem ảnh hưởng trên hồ sơ mẫu, chạy tự kiểm | [ĐIỀN: ưu tiên] | |

Các mục 4.2 tới 4.5 dưới đây trình bày các tương tác chính của MVP qua use case và user story, mỗi mục có tiêu chí chấp nhận. Trong đó có hai ca "không nên vay" và bước chuyên viên VPBank duyệt lời tư vấn trước khi khách hàng thấy. Các ví dụ dùng hồ sơ mẫu trong bộ dữ liệu của đề; mọi con số do app tính, không tính tay. Dòng "Test tự động" cho biết tiêu chí đó được kiểm bằng test end-to-end chạy trên app thật.

### 4.2. Tác nhân

| Tác nhân | Màn chính |
| --- | --- |
| Chủ doanh nghiệp | Cho Bizziz đọc dữ liệu, Tổng quan, Dòng tiền, Phương án, Giấy tờ, Hỏi Bizziz |
| Kế toán | Kiểm số liệu, cùng các màn của chủ doanh nghiệp |
| Chuyên viên VPBank | Hàng đợi duyệt, Hồ sơ đang mở, Nhật ký |
| Vận hành | Tham số, Kiểm thử và bảo vệ, Dấu vết agent, Nhật ký |
| Bizziz | Chạy phân tích và soạn lời tư vấn; không có màn riêng |

### 4.3. Hồ sơ mẫu trong các ví dụ

| Hồ sơ | Tình huống | Nguồn |
| --- | --- | --- |
| Anh Minh | Sắp thiếu tiền, có nhiều cách vay | Tình huống 1 của đề bài |
| Chị Lan | Chỉ làm việc với VPBank | Tình huống 2 của đề bài |
| Anh Hùng | Lỗ kéo dài, định vay thêm | Tình huống 3 của đề bài |
| Chị Hoa | Đơn may cần vốn trước 23/12 | Tình huống 4 của đề bài |
| Anh Phong | Cần vốn cho một đơn đang lỗ | Ca biên đội thêm |
| Chị Thảo | Không thiếu tiền, có tuần sát mức nên giữ | Ca biên đội thêm |
| Cô Sáu | Hộ kinh doanh mới mở | Ca biên đội thêm |

### 4.4. Use case

#### UC-01 · Đồng ý chia sẻ dữ liệu

- **Tác nhân:** chủ doanh nghiệp.
- **Kích hoạt:** mở app lần đầu.
- **Luồng chính:** bật ba nguồn dữ liệu (CIC, tài khoản, hóa đơn) → bấm "Đồng ý và kết nối" → hệ thống ghi thời điểm và phạm vi đồng ý.
- **Luồng khác:** thiếu một nguồn thì nút bị khóa. Gọi đọc dữ liệu khi chưa đồng ý thì API từ chối (HTTP 403).
- **Tiêu chí chấp nhận:** có bản ghi đồng ý kèm giờ; trước đó không màn nào hiện số liệu.
- **Yêu cầu:** BR-01.
- **Test tự động:** có.

#### UC-02 · Kiểm số liệu và chạy phân tích

- **Tác nhân:** kế toán.
- **Kích hoạt:** chủ doanh nghiệp đã đồng ý.
- **Luồng chính:** xem 7 số liệu kèm nguồn → nhập ngày nộp hồ sơ dự kiến (không bắt buộc) → chạy → màn "Bizziz đang phân tích" hiện tiến độ từng bước.
- **Luồng khác:** thấy số sai thì ghi chú gửi chuyên viên; phân tích vẫn chạy.
- **Tiêu chí chấp nhận:** chỉ chạy được khi hồ sơ đã có đồng ý hoặc vừa bị chuyên viên trả lại; trạng thái khác thì API từ chối (HTTP 409).
- **Giải quyết:** PB-02. **Yêu cầu:** BR-02, BR-15.

#### UC-03 · Xem sức khỏe dòng tiền

- **Tác nhân:** chủ doanh nghiệp.
- **Kích hoạt:** phân tích xong.
- **Luồng chính:** Tổng quan cho biết số dư và tuần có thể bắt đầu thiếu tiền. Dòng tiền vẽ 26 tuần, mức nên giữ vẽ riêng.
- **Luồng khác:** không thiếu tiền; hoặc không tuần nào âm nhưng có tuần dưới mức nên giữ (chị Thảo).
- **Tiêu chí chấp nhận:** hồ sơ anh Minh hiện "Có thể thiếu tiền từ tuần 24/12" và số dư thấp nhất −4,96 tỷ; chưa hiện phương án vay.
- **Giải quyết:** PB-01, PB-02. **Yêu cầu:** BR-03.
- **Test tự động:** có.

#### UC-04 · Chuyên viên duyệt hoặc trả lại lời tư vấn

- **Tác nhân:** chuyên viên VPBank.
- **Kích hoạt:** có hồ sơ chờ duyệt.
- **Luồng chính:** mở hàng đợi → mở hồ sơ: dòng tiền, khuyến nghị, các phương án bị loại kèm lý do, giấy tờ, phần "Khách sẽ thấy" → bấm "Duyệt lời tư vấn".
- **Luồng khác:** trả lại thì bắt buộc ghi lý do (thiếu lý do thì HTTP 422); Bizziz chạy lại và hồ sơ quay về hàng đợi. Duyệt theo bản cũ thì HTTP 409.
- **Tiêu chí chấp nhận:** mọi quyết định vào nhật ký; chuyên viên không sửa được con số.
- **Giải quyết:** PB-07. **Yêu cầu:** BR-10.
- **Test tự động:** có.

#### UC-05 · Xem phương án vay và giấy tờ

- **Tác nhân:** chủ doanh nghiệp.
- **Kích hoạt:** chuyên viên đã duyệt lời tư vấn loại "Vay" hoặc "Vay một phần".
- **Luồng chính:** màn Phương án cho biết số tiền, khi nào tiền về, chi phí, lãi suất (ghi rõ là số minh họa), nguồn trả nợ, hạn nộp hồ sơ, phương án của VPBank → màn Giấy tờ là danh sách cần chuẩn bị, đánh dấu được "Đã có rồi".
- **Luồng khác:** nộp hồ sơ muộn thì chỉ vay được một phần, phần còn lại xử lý bằng cách không vay (chị Hoa nộp ngày 15/12).
- **Tiêu chí chấp nhận:** hồ sơ anh Minh: 5,31 tỷ, nộp trước 15/12/2026 cho khoản chi ngày 25/12/2026, có so với phương án VPBank. Hồ sơ chị Hoa: 3,89 tỷ, trả nợ bằng đơn hàng đã ký.
- **Giải quyết:** PB-03, PB-05, PB-06, PB-09. **Yêu cầu:** BR-04, BR-05, BR-07, BR-08, BR-09.
- **Test tự động:** có.

#### UC-06 · Được khuyên chưa nên vay

- **Tác nhân:** chủ doanh nghiệp.
- **Kích hoạt:** bước kiểm "có nên vay không" chặn khoản vay.
- **Luồng chính:** màn Phương án hiện "Chưa nên vay lúc này" kèm lý do → kế hoạch từng bước để xoay tiền không cần vay, mỗi bước "Đánh dấu đã làm".
- **Luồng khác:** đơn hàng cần vốn đang lỗ (anh Phong); hộ kinh doanh chưa có nguồn trả nợ (cô Sáu).
- **Tiêu chí chấp nhận:** hồ sơ anh Hùng có lời tư vấn "Chưa nên vay", không sản phẩm nào được xếp đầu; chuyên viên vẫn thấy danh sách sản phẩm đủ điều kiện.
- **Giải quyết:** PB-04. **Yêu cầu:** BR-06.
- **Test tự động:** có.

#### UC-07 · Hỏi Bizziz

- **Tác nhân:** chủ doanh nghiệp, kế toán.
- **Kích hoạt:** gõ câu hỏi hoặc bấm câu hỏi gợi ý.
- **Luồng chính:** Bizziz trả lời tối đa 3 câu, chỉ dùng con số hệ thống đã tính, kèm mục "Số đã dùng" bấm xem được nguồn.
- **Luồng khác:** hỏi về phương án trước khi chuyên viên duyệt thì Bizziz nói đang chờ chuyên viên. Câu hỏi ngoài phạm vi hoặc câu cài lệnh thì Bizziz từ chối lịch sự. Mô hình AI lỗi thì dùng câu trả lời mẫu.
- **Tiêu chí chấp nhận:** trước khi chuyên viên duyệt, câu trả lời không nêu sản phẩm hay số tiền đề xuất.
- **Yêu cầu:** BR-13, BR-16, BR-17.
- **Test tự động:** có.

#### UC-08 · Đổi tham số phương pháp

- **Tác nhân:** vận hành.
- **Kích hoạt:** muốn thử một giá trị tham số khác.
- **Luồng chính:** chọn giá trị mới → xem kết quả của 7 hồ sơ mẫu thay đổi ra sao → bấm "Khôi phục mặc định" khi xong.
- **Luồng khác:** giá trị ngoài khoảng cho phép thì bị từ chối (HTTP 422).
- **Tiêu chí chấp nhận:** lời tư vấn đã duyệt không đổi theo, vì mỗi lượt phân tích giữ nguyên tham số lúc chạy.
- **Yêu cầu:** BR-18.

### 4.5. User story

#### US-01 · Biết trước có thiếu tiền không

Là chủ doanh nghiệp, tôi muốn biết trước tuần nào số dư âm, để kịp chuẩn bị trước ngày phải chi.

- **Given** hồ sơ anh Minh đã đồng ý chia sẻ dữ liệu và kế toán đã chạy phân tích
- **When** chủ doanh nghiệp mở Tổng quan
- **Then** thấy "Có thể thiếu tiền từ tuần 24/12" và số dư thấp nhất −4,96 tỷ, chưa thấy phương án vay

#### US-02 · Tách khoản thiếu thật khỏi mức nên giữ

Là kế toán, tôi muốn thấy khoản thiếu thật và mức nên giữ là hai số riêng, để không vay quá tay.

- **Given** hồ sơ chị Thảo không tuần nào âm nhưng có tuần dưới mức nên giữ
- **When** mở Dòng tiền
- **Then** thấy "Không cần" ở số tiền cần chuẩn bị, lời tư vấn là "Chưa cần vay", không đề xuất khoản vay nào

#### US-03 · Chỉ nhận lời tư vấn đã được chuyên viên xem lại

Là chủ doanh nghiệp, tôi chỉ nhận lời tư vấn đã có người của ngân hàng xem lại.

- **Given** hồ sơ chị Lan đã phân tích xong, chuyên viên chưa duyệt
- **When** chủ doanh nghiệp mở Phương án, hoặc gọi API lấy lời tư vấn
- **Then** thấy màn "Chuyên viên VPBank đang xem lại lời tư vấn", còn API trả HTTP 423

#### US-04 · Trả lại hồ sơ phải có lý do

Là chuyên viên VPBank, tôi muốn trả hồ sơ kèm lý do, để Bizziz chạy lại và tôi duyệt bản mới.

- **Given** hồ sơ anh Minh đang chờ duyệt
- **When** chuyên viên bấm trả lại mà để trống lý do
- **Then** bị chặn ngay trên màn hình, và API trả HTTP 422
- **And** khi đã có lý do, Bizziz chạy lượt mới; duyệt theo lượt cũ thì API trả HTTP 409

#### US-05 · Không nên vay khi vay chỉ để bù lỗ

Là chủ doanh nghiệp đang lỗ, tôi muốn được nói thẳng khi vay không giải quyết được vấn đề, và được chỉ cách khác.

- **Given** hồ sơ anh Hùng có lãi gộp 15,2% doanh thu, thấp hơn chi phí vận hành bằng 25,1% doanh thu; số dư không trở lại dương trong 26 tuần
- **When** chuyên viên duyệt lời tư vấn và chủ doanh nghiệp mở Phương án
- **Then** thấy "Chưa nên vay lúc này", lý do "Bán hàng đang lỗ sau chi phí", và kế hoạch "Xoay tiền không cần vay"

#### US-06 · Không vay để làm một đơn hàng lỗ

Là chủ xưởng may, tôi muốn được cảnh báo khi đơn hàng cần vốn có chi phí cao hơn giá trị đơn.

- **Given** hồ sơ anh Phong có đơn hàng mà chi phí làm đơn lớn hơn giá trị đơn, dù vẫn đủ điều kiện sản phẩm
- **When** Bizziz phân tích xong và chuyên viên duyệt
- **Then** lời tư vấn là "Chưa nên vay", lý do "Đơn hàng cần vốn đang lỗ", kèm câu "Vay để làm đơn chỉ làm lỗ thêm."

#### US-07 · Biết hạn nộp hồ sơ để tiền về kịp

Là chủ doanh nghiệp, tôi muốn biết ngày nộp hồ sơ muộn nhất để tiền về trước khoản chi lớn.

- **Given** hồ sơ chị Hoa có khoản chi lớn ngày 23/12/2026
- **When** chủ doanh nghiệp xem Phương án sau khi chuyên viên duyệt
- **Then** thấy câu "Nộp hồ sơ trước …, để tiền về trước khoản chi lớn 23/12/2026."
- **And** nếu kế toán nhập ngày nộp 15/12/2026, lời tư vấn chuyển thành vay một phần 2 tỷ, còn 1,89 tỷ xử lý bằng cách không vay

#### US-08 · So với phương án của VPBank

Là chủ doanh nghiệp xem khoản vay trên cả thị trường, tôi muốn thấy phương án VPBank gần nhất được so công bằng với lựa chọn đứng đầu.

- **Given** hồ sơ anh Minh có lựa chọn đứng đầu là một sản phẩm của MB
- **When** chủ doanh nghiệp xem Phương án
- **Then** thấy khối "So với gói của VPBank", và lựa chọn đứng đầu rẻ hơn khoảng 38 triệu

#### US-09 · Hỏi con số này từ đâu ra

Là kế toán, tôi muốn bấm vào một con số để xem dữ liệu gốc và phép tính đã tạo ra nó.

- **Given** bất kỳ màn nào của khách hàng có con số gạch chân chấm
- **When** bấm vào con số
- **Then** thấy nguồn và cách tính; câu trả lời của Hỏi Bizziz cũng liệt kê "Số đã dùng"

<!-- trang mới -->

## 5. Quy tắc nghiệp vụ và tham số (Business rules and parameters)

### 5.1. Quy tắc bắt buộc của đề

- **R-01 Phụ lục A:** sản phẩm vướng một trong 10 điều kiện ở Phụ lục A của đề là bị loại, không dùng điểm để bù. Bộ lọc khớp 684/684 cặp hồ sơ và sản phẩm trong bộ bài mẫu (practice set) của đề.
- **R-02 Vị thế tiền tham chiếu:** `B(k) = B(k−1) + thu(k) − chi(k)`, với B(0) là tiền khả dụng ngày đánh giá. Dự báo 26 tuần, tuần 1 là 3–9/12/2026. Khớp 50/50 hồ sơ của bộ bài mẫu.
- **R-03 Phạm vi tư vấn:** hồ sơ phạm vi thị trường so với danh mục sản phẩm của cả thị trường, kèm phương án VPBank gần nhất. Hồ sơ phạm vi VPBank chỉ xét sản phẩm VPBank.

### 5.2. Phương pháp của đội

Đề không bắt dùng công thức nào. Mỗi quy tắc dưới đây là lựa chọn của đội; giá trị và lý do của từng tham số nằm ở bảng 5.3.

- **R-04 Nhu cầu vốn:** có tuần âm thì nhu cầu bằng thâm hụt thật lớn nhất cộng mức nên giữ, làm tròn lên triệu đồng. Không tuần nào âm thì nhu cầu bằng 0; có tuần dưới mức nên giữ thì cảnh báo, không đề xuất vay.
- **R-05 Khả thi:** tiền về không muộn hơn ngày khoản chi lớn cộng số ngày chủ tự xoay được; số ngày dùng vốn nằm trong kỳ hạn; số tiền bằng mức nhỏ nhất trong ba số: nhu cầu, trần của sản phẩm, giá trị chứng từ làm nguồn trả nợ nhân tỷ lệ ứng trước. Mỗi chứng từ chỉ làm nguồn cho một khoản.
- **R-06 Chi phí:** số tiền × lãi năm × số ngày / 365 + số tiền × phí. Lãi suất nội suy trong dải thấp nhất – cao nhất của sản phẩm theo nhóm nợ CIC, hiện kèm mức tin cậy theo cơ sở lãi suất của sản phẩm.
- **R-07 Xếp hạng:** phương án kịp ngày chi đứng trên phương án không kịp; sau đó theo điểm (mức đáp ứng, chi phí, kịp thời, kỳ hạn); rồi chi phí thấp hơn; rồi tiền về nhanh hơn. Sản phẩm VPBank chấm cùng tiêu chí với mọi sản phẩm khác.
- **R-08 Cổng có nên vay:** chặn khuyến nghị vay khi lỗ kéo dài, khi không có nguồn trả nợ trong 26 tuần, hoặc khi đơn hàng cần vốn đang lỗ.
- **R-09 Loại lời tư vấn:** mức đáp ứng nhu cầu từ ngưỡng "Vay" trở lên là "Vay"; từ ngưỡng "Vay một phần" là "Vay một phần" kèm cách không vay; thấp hơn là "Chưa đủ điều kiện vay". Thêm hai loại: "Chưa cần vay" khi không thiếu tiền, "Chưa nên vay" khi cổng chặn.

### 5.3. Bảng tham số

Giá trị dưới đây là mặc định trong code. Vận hành đổi được ở màn Tham số; mỗi lần đổi được ghi nhật ký và chỉ áp cho lượt chạy sau. Cột "Gốc" cho biết giá trị lấy từ file tham khảo về cách khuyến nghị đi kèm bộ dữ liệu của đề ("Tham khảo"), hay do đội đặt ("Đội"). Đề nói file đó chỉ để tham khảo, nên mỗi tham số cần lý do riêng của đội.

| Tham số | Giá trị | Ý nghĩa | Gốc | Lý do, nguồn |
| --- | --- | --- | --- | --- |
| Ngày bắt đầu đếm (`evalDate`) | 03/12/2026 | Ngày đánh giá của bộ dữ liệu; số ngày tới khi tiền về đếm từ đây | Đội | [ĐIỀN: lý do, nguồn] |
| Ngày nộp hồ sơ (`submitDate`) | Trống | Ngày nộp kế toán nhập; để trống thì đếm từ ngày đánh giá | Đội, ASSUMPTION | [ĐIỀN: lý do, nguồn] |
| Mức nên giữ: số ngày chi phí vận hành (`bufferDays`) | 14 ngày | Mức nên giữ bằng số lớn hơn giữa (số ngày này / 30 × chi phí vận hành một tháng) và mức tối thiểu; tách riêng khỏi thâm hụt | Tham khảo | [ĐIỀN: lý do, nguồn] |
| Mức nên giữ tối thiểu (`bufferMin`) | 30 triệu đồng | Sàn của mức nên giữ | Tham khảo | [ĐIỀN: lý do, nguồn] |
| Số tiền tối thiểu đáng xét (`minAmount`) | 50 triệu đồng | Khoản nhỏ nhất đáng đề xuất | Tham khảo | [ĐIỀN: lý do, nguồn] |
| Ngưỡng "Vay" (`loanCover`) | 70% | Mức đáp ứng nhu cầu từ đây trở lên thì lời tư vấn là "Vay" | Tham khảo | [ĐIỀN: lý do, nguồn] |
| Ngưỡng "Vay một phần" (`partialCover`) | 45% | Từ đây tới dưới ngưỡng "Vay" là "Vay một phần" kèm cách không vay; thấp hơn là chưa đủ điều kiện vay | Tham khảo | [ĐIỀN: lý do, nguồn] |
| Cổng lỗ kéo dài: chênh tối thiểu (`structuralPP`) | 0,5 điểm % | Chặn khi lãi gộp thấp hơn tỷ lệ chi phí vận hành trên doanh thu quá mức này | Tham khảo | [ĐIỀN: lý do, nguồn] |
| Lãi suất dùng tính chi phí (`rateMode`) | Nội suy theo CIC | Nội suy trong dải lãi theo nhóm nợ CIC; cách khác là lấy trần của dải (thận trọng) | Tham khảo, đội chọn | [ĐIỀN: lý do, nguồn] |
| Vị trí trong dải lãi theo nhóm CIC (`cicFactor`) | 0,15 · 0,55 · 0,85 · 1 · 1 | Hệ số cho nhóm nợ 1 tới 5 | Tham khảo | [ĐIỀN: lý do, nguồn] |
| Cộng hệ số lãi khi doanh nghiệp dưới 3 năm (`youngBonus`) | 0,1 | Cộng vào hệ số theo nhóm CIC | Đội | [ĐIỀN: lý do, nguồn] |
| Kỳ hạn (`tenorRule`) | Không vượt kỳ hạn | Số ngày dùng vốn phải nằm trong kỳ hạn tối đa; cách khác là trừ điểm khi quá 1,25 lần, loại khi quá 1,5 lần | Tham khảo | [ĐIỀN: lý do, nguồn] |
| Trần vay vốn lưu động tuần hoàn VPBank khi tín chấp (`revUnsecuredCap`) | 2 tỷ đồng | Trần khi khoản vay chỉ dựa vào CIC và doanh thu, không có tài sản bảo đảm, thay cho 8 tỷ trong danh mục | Tham khảo | [ĐIỀN: lý do, nguồn] |
| Số ngày dùng vốn tối thiểu (`minUseDays`) | 7 ngày | Sàn số ngày dùng vốn của một khoản vay | Tham khảo | [ĐIỀN: lý do, nguồn] |
| Sàn TMĐT trả tiền sau (`marketplaceDays`) | 30 ngày | Doanh thu đang chờ trên sàn về sau số ngày này | Đội, ASSUMPTION | [ĐIỀN: lý do, nguồn] |
| Trọng số điểm (`w`) | Đáp ứng 0,34 · chi phí 0,36 · kịp 0,16 · kỳ hạn 0,14 | Trọng số khi xếp hạng phương án | Tham khảo, đội chia lại | [ĐIỀN: lý do, nguồn] |
| Trọng số khi gấp (`wUrgent`) | Đáp ứng 0,30 · chi phí 0,16 · kịp 0,40 · kỳ hạn 0,14 | Dùng khi cần tiền trong 4 ngày và chủ không tự xoay được ngày nào | Đội | [ĐIỀN: lý do, nguồn] |

## 6. Phạm vi MVP, loại trừ, giả định, rủi ro (MVP scope, exclusions, assumptions and risks)

### 6.1. Trong phạm vi

Một quyết định vốn lưu động, chủ yếu là bước 2 tới 5 của hành trình khách hàng trong đề: phân tích, dự báo, đánh giá, khuyến nghị.

- 9 màn cho khách hàng (từ Chào mừng tới Hỏi Bizziz) và 6 màn console (từ Hàng đợi duyệt tới Nhật ký), xem D05.
- Agent 10 bước, API (D07), 4 việc dùng LLM, việc nào cũng đi qua lớp kiểm soát (D08).
- Chạy được cho cả 1.350 hồ sơ. Hộ kinh doanh được xét đúng điều kiện đối tượng của từng sản phẩm, nhưng chưa có thiết kế riêng.

### 6.2. Loại trừ

- Lập tờ trình, thẩm định, quyết định cho vay, chuyển tiền, ký hợp đồng, theo dõi sau khi tiền về, cấp lại hạn mức: thuộc lộ trình sau MVP.
- Tự tính xác suất vỡ nợ (PD) hay xếp hạng tín dụng khi chưa có mô hình đã kiểm định.
- Báo cáo tín dụng đầy đủ. Bộ dữ liệu không có bảng cân đối kế toán, lợi nhuận sau thuế, số liệu năm trước, lịch trả gốc, nên app không tính các chỉ tiêu như vốn lưu động ròng, khả năng thanh toán, DSCR, và không tự sinh các số đó.
- Tìm khách tiềm năng, cảnh báo chủ động từ phía ngân hàng.
- Kết nối thật tới CIC, core banking, hóa đơn điện tử. MVP giả lập các hệ thống này bằng gói dữ liệu của đề.

### 6.3. Giả định

| Giả định | Nhãn |
| --- | --- |
| Số ngày tới khi tiền về đếm từ ngày đánh giá 03/12/2026, hoặc từ ngày nộp hồ sơ kế toán nhập | ASSUMPTION |
| Hồ sơ không có khoản chi lớn thì lấy ngày đầu của tuần âm đầu tiên làm hạn | ASSUMPTION |
| Doanh thu chờ trên sàn TMĐT về sau 30 ngày | ASSUMPTION |
| Giấy tờ riêng theo sản phẩm do đội định nghĩa, vì gói dữ liệu cố ý không cung cấp | ASSUMPTION |
| Trong sandbox, coi như khách đã đồng ý tra CIC; bước đồng ý vẫn hiện và được ghi lại | Theo đề |
| Lãi suất, phí, điều kiện trong gói dữ liệu phần lớn là số minh họa | Theo đề |
| [ĐIỀN: giả định đội thêm khi chốt tham số hoặc business case] | [ĐIỀN] |

### 6.4. Rủi ro

| Rủi ro | MVP đang giảm thế nào | Còn lại, ai theo dõi |
| --- | --- | --- |
| LLM bịa số hoặc viết như thể khoản vay đã được chấp thuận | Lớp kiểm soát kiểm từng con số, từ cấm và mã nội bộ; câu không đạt thì thay bằng câu mẫu; test end-to-end quét chữ trên mọi màn khách hàng (D08) | [ĐIỀN] |
| Lộ dữ liệu giữa các khách | Mỗi yêu cầu chỉ đọc một hồ sơ; có test end-to-end riêng cho việc tách dữ liệu | [ĐIỀN] |
| Dữ liệu gửi sang AI bên thứ ba ở nước ngoài | Che tên, mã số thuế, số tài khoản trước khi gửi; yêu cầu gửi đi không mang thông tin người dùng | [ĐIỀN: đánh giá chuyển dữ liệu xuyên biên giới khi lên sản phẩm thật] |
| Lãi suất minh họa khác thực tế, xếp hạng đổi khi có giá thật | Nhãn "minh họa, cần ngân hàng xác nhận"; chuyên viên xác nhận; khối VPBank nói mức lãi nào làm đổi thứ hạng | [ĐIỀN] |
| Khoản vay dựa vào một đơn hoặc một khách (như tình huống 4) | Lời tư vấn nêu rủi ro tiền khách nợ tập trung và giao hàng trễ | [ĐIỀN] |
| Số liệu đầu vào sai | Kế toán kiểm 7 số có nguồn, báo số sai cho chuyên viên | [ĐIỀN] |
| Chuyên viên duyệt qua loa | Chuyên viên thấy đủ lý do loại từng sản phẩm, phần "Khách sẽ thấy" và nguồn từng con số; trả lại phải có lý do | [ĐIỀN: biện pháp tổ chức, ví dụ chỉ tiêu kiểm mẫu] |
| Chi phí LLM vượt kế hoạch | Một trần chi phí LLM chung cho cả app; hết trần thì dùng câu mẫu, luồng không dừng | [ĐIỀN] |
| Tham số chưa có lý do riêng của đội | Mọi tham số ở một chỗ, đổi được ở màn Tham số; lời tư vấn đã duyệt không đổi theo | [ĐIỀN] |

Đội đã rà soát an toàn hai lượt và sửa các lỗi tìm được.

## 7. Chỉ số thành công và lợi ích (Success metrics and expected benefits)

| Chỉ số | Hiện trạng MVP | Mục tiêu khi thử thật | Đo thế nào |
| --- | --- | --- | --- |
| Logic khớp đáp án mẫu | Dòng tiền khớp 50/50 hồ sơ, Phụ lục A khớp 684/684 cặp | Giữ 100% | Test tự động, `pnpm test` |
| Bốn tình huống và các ca biên chạy trọn | 18/18 test end-to-end | [ĐIỀN: số ở commit nộp] | `pnpm e2e` |
| Câu LLM qua lớp kiểm soát | [ĐIỀN: từ `pnpm llm:eval`, D08 mục 5] | [ĐIỀN] | Nhật ký gọi LLM, màn Dấu vết agent |
| Thời gian chuyên viên làm một hồ sơ | [ĐIỀN: hiện nay, nguồn] | [ĐIỀN] | [ĐIỀN] |
| Khách biết thiếu tiền trước ngày chi bao lâu | [ĐIỀN] | [ĐIỀN] | [ĐIỀN] |
| Hồ sơ đủ giấy tờ ngay lần nộp đầu | [ĐIỀN] | [ĐIỀN] | [ĐIỀN] |
| [ĐIỀN: chỉ số khác, ví dụ tỷ lệ lời tư vấn bị chuyên viên trả lại] | | | |

Lợi ích dự kiến cho ngân hàng, chi tiết ở bảng business case nộp kèm:

- CapEx {{bc.capex.base}}, OpEx cộng {{bc.years}} năm {{bc.opex.base}}, lợi ích cộng {{bc.years}} năm {{bc.benefit.base}} (triệu đồng, kịch bản cơ sở, đã nhân mức dùng từng năm).
- ROI 3 năm: thấp {{bc.roi.low}}, cơ sở {{bc.roi.base}}, cao {{bc.roi.high}}; hoàn vốn {{bc.payback.base}}.
- Lợi ích cho SME: [ĐIỀN: định tính hoặc có số, có nguồn]

## 8. Ma trận truy vết: vấn đề → yêu cầu → MVP → kiểm thử

| Vấn đề | Yêu cầu | Use case, user story | MVP làm ở đâu | Kiểm bằng |
| --- | --- | --- | --- | --- |
| PB-01 | BR-03 | UC-03, US-01 | Bước 3 dự báo; màn Tổng quan, Dòng tiền | Test dòng tiền khớp 50/50 hồ sơ; test end-to-end tình huống 1 |
| PB-02 | BR-03, BR-07, BR-15 | UC-02, UC-03, US-02 | Nhu cầu bằng thâm hụt cộng mức nên giữ; màn Kiểm số liệu | Test dòng tiền; test end-to-end hồ sơ chị Thảo |
| PB-03 | BR-04, BR-05 | UC-05 | Bước 4–6; màn Phương án, Hồ sơ đang mở | Test Phụ lục A khớp 684/684 cặp; test end-to-end tình huống 1 và 2 |
| PB-04 | BR-06 | UC-06, US-05, US-06 | Bước 7 cổng có nên vay; màn Chưa nên vay, kế hoạch không vay | Test cổng; test end-to-end tình huống 3 và hồ sơ anh Phong |
| PB-05 | BR-09 | UC-05 | Bước 9 danh sách giấy tờ; màn Giấy tờ cần chuẩn bị | Test khuyến nghị; test end-to-end tình huống 1 |
| PB-06 | BR-05, BR-09 | UC-05, US-07 | Bước 5 kiểm kịp ngày chi, hạn nộp muộn nhất | Test khả thi; test end-to-end tình huống 4, nộp ngày 15/12 |
| PB-07 | BR-02, BR-10 | UC-04, US-04 | Agent 10 bước; màn Hàng đợi duyệt, Hồ sơ đang mở | Test end-to-end trả lại hồ sơ; test điều phối agent |
| PB-08 | BR-04, BR-08 | US-08 | Bước 8 phạm vi, so với gói VPBank | Test phạm vi; test end-to-end tình huống 2 và 4 |
| PB-09 | BR-07, BR-13 | UC-05, US-09 | Nguồn trả nợ có tên và ngày; bấm số xem nguồn | Test nguồn con số; test end-to-end tình huống 4 |
| Bảo vệ bắt buộc: chuyên viên duyệt trước khi khách thấy | BR-10 | UC-04, US-03, US-04 | Màn chờ; API trả 423 trước khi duyệt | Test end-to-end các bảo vệ |
| Bảo vệ bắt buộc: không hứa khoản vay | BR-11 | | Danh sách từ cấm chung; câu "Đây là tư vấn…" | Test lớp kiểm soát; quét chữ mọi màn khách hàng |
| Bảo vệ bắt buộc: đồng ý dữ liệu | BR-01 | UC-01 | Màn Cho Bizziz đọc dữ liệu; API trả 403 khi chưa đồng ý | Test đồng ý; test end-to-end các bảo vệ |
| Bảo vệ bắt buộc: che dữ liệu cá nhân | BR-12 | | Che tên trước khi gửi LLM; nhật ký đã che | Test lớp kiểm soát |
| Bảo vệ bắt buộc: con số truy được nguồn | BR-13 | UC-07, US-09 | Mỗi số kèm bảng, cột, dòng dữ liệu và phép tính | Test nguồn con số |
| Tách dữ liệu giữa các khách | BR-14 | | Mỗi yêu cầu chỉ đọc một hồ sơ | Test end-to-end tách dữ liệu |
| Hỏi Bizziz chỉ dùng số đã tính | BR-16, BR-17 | UC-07 | Hỏi Bizziz; câu mẫu khi LLM lỗi | Test end-to-end khi LLM lỗi |
| Tham số công khai, đổi được | BR-18 | UC-08 | Màn Tham số; mỗi lượt chạy giữ tham số lúc chạy | |
