# Thư mục nộp bài

Đây là nơi nhóm viết 11 sản phẩm nộp cho ban tổ chức [ASM §8](../0.%20ASSIGNMENT.md:145). Mọi file đều viết bằng Markdown: sửa được trong Obsidian, VS Code hoặc ngay trên GitHub. Chạy một lệnh là xuất ra đúng định dạng nộp: .pptx, .docx, .pdf, .xlsx, .png, .svg. Làm gì, ai làm, hạn khi nào thì xem [6. TEAM_TODO.md](../6.%20TEAM_TODO.md). File này chỉ nói cách làm.

## Đề khóa định dạng nào

Đề chỉ khóa hai định dạng:
- D1 phải là .pptx, tối đa 10 slide [ASM §8-D1](../0.%20ASSIGNMENT.md:149).
- D2 phải là .docx [§8-D2](../0.%20ASSIGNMENT.md:150).

D9 và D10 nằm trên GitHub, D11 là video. Các sản phẩm còn lại để tự do, nên lệnh xuất làm cả .docx lẫn .pdf để nhóm chọn.

| Mã | Sản phẩm | Nhóm sửa file | Lệnh xuất ra (trong `_export/`) |
| --- | --- | --- | --- |
| [§8-D1](../0.%20ASSIGNMENT.md:149) | Project Overview | [D01. SLIDES.md](D01.%20SLIDES.md) | `D01-Project-Overview.pptx`, `.pdf` |
| [§8-D2](../0.%20ASSIGNMENT.md:150) | BRD | [D02. BRD.md](D02.%20BRD.md) (tự ghép D04) | `D02-BRD.docx`, `.pdf` |
| [§8-D3](../0.%20ASSIGNMENT.md:151) | Business Flow As-Is / To-Be | [D03. BUSINESS_FLOW.md](D03.%20BUSINESS_FLOW.md) | `.pdf`, `.docx`, sơ đồ `.png` `.svg` |
| [§8-D4](../0.%20ASSIGNMENT.md:152) | Use Cases & User Stories | [D04. USE_CASES.md](D04.%20USE_CASES.md) | nằm trong BRD, kèm bản riêng `.docx` `.pdf` |
| [§8-D5](../0.%20ASSIGNMENT.md:153) | Wireframe / UI Mockup | [D05. WIREFRAMES.md](D05.%20WIREFRAMES.md) + [assets/screens/d05/](assets/screens/d05/) | `.pdf`, `.docx` |
| [§8-D6](../0.%20ASSIGNMENT.md:154) | Sequence Diagram | [D06. SEQUENCE.md](D06.%20SEQUENCE.md) | `.pdf`, `.docx`, sơ đồ `.png` `.svg` |
| [§8-D7](../0.%20ASSIGNMENT.md:155) | API Specification | [D07. API_SPEC.md](D07.%20API_SPEC.md) (bảng tự sinh từ code) | `.pdf`, `.docx` |
| [§8-D8](../0.%20ASSIGNMENT.md:156) | Prompt Engineering | [D08. PROMPT_ENGINEERING.md](D08.%20PROMPT_ENGINEERING.md) (prompt và model tự lấy từ code) | `.docx`, `.pdf` |
| [§8-D9](../0.%20ASSIGNMENT.md:157) | Source code | [00. SUBMISSION.md](00.%20SUBMISSION.md): link repo và commit nộp | không có file |
| [§8-D10](../0.%20ASSIGNMENT.md:158) | README | [D10. README_TESTING.md](D10.%20README_TESTING.md), viết xong dán vào [README.md](../../README.md) ở gốc repo | `D10-README-Testing.md` (sẵn để dán) |
| [§8-D11](../0.%20ASSIGNMENT.md:159) | Video demo | [D11. VIDEO_SCRIPT.md](D11.%20VIDEO_SCRIPT.md): kịch bản quay | `.pdf`, `.docx` (video quay riêng) |
| [§8.2](../0.%20ASSIGNMENT.md:171) | Business case | [BUSINESS_CASE.md](BUSINESS_CASE.md) | `Business-Case.xlsx` (công thức tính sẵn), `.pdf`; số tự vào slide |

## Cách sửa

1. **Chỗ cần điền** được đánh dấu `[ĐIỀN: …]`. Lệnh `pnpm output:check` liệt kê hết các chỗ này, kèm file và dòng. Trong file xuất ra, chỗ nào chưa điền sẽ tô vàng để không lọt.
2. **Gợi ý cho nhóm** là các khối trích dẫn mở đầu bằng `> 💡`. Chúng chỉ để đọc khi viết và không đi vào file nộp.
3. **Thông tin dùng chung** (tên đội, commit nộp, các link) chỉ điền một lần trong [00. SUBMISSION.md](00.%20SUBMISSION.md). Ở file khác, viết `{{commit}}`, `{{team}}`… và khi xuất sẽ tự thay bằng giá trị thật. Số của business case cũng dùng cách này: `{{bc.<capex|opex|benefit|total|net|npv|roi|payback>.<low|base|high>}}`, ví dụ `{{bc.roi.base}}`.
4. **Phần tự sinh** nằm giữa `<!-- auto:… -->` và `<!-- /auto:… -->`. Lệnh xuất viết lại phần này từ code: API, prompt, model, tham số. Nhờ vậy tài liệu luôn khớp với code [ASM §8-D8](../0.%20ASSIGNMENT.md:156). Đừng sửa tay phần này. Muốn đổi thì sửa code, rồi chạy lại lệnh.
   - Riêng cột "Lý do / nguồn" trong bảng tham số là phần nhóm tự viết, và vẫn được giữ nguyên khi đồng bộ.
5. **Sơ đồ** viết bằng khối ` ```mermaid `. Obsidian và GitHub vẽ ngay khi mở file, còn lệnh xuất tạo ra file `.png` và `.svg`.
6. **Slide** cách nhau bằng một dòng `---`, trước dòng đó phải có một dòng trống. Ghi chú cho người nói viết sau dòng `Note:`.
7. **Ảnh** bỏ vào [assets/](assets/), rồi chèn bằng `![chú thích](assets/ten-anh.png)`. Ảnh chụp app thật lấy bằng `pnpm e2e screens`, sau đó `pnpm output:screens` chép chúng vào [assets/screens/](assets/screens/).
8. **Ghép file:** dòng `<!-- include: D04. USE_CASES.md -->` sẽ được thay bằng nội dung của file đó khi xuất. Tiêu đề của file được ghép tự lùi xuống một cấp, nằm dưới mục chứa nó.
9. **Business case** theo mặc định của Phụ lục B [ASM §AppB](../0.%20ASSIGNMENT.md:234): 3 năm, chiết khấu 12%, 1.760 giờ cho mỗi FTE, mức dùng 20%, 50%, 80%.
   - CapEx tính một lần ở năm 0.
   - OpEx và Lợi ích ghi theo năm, ở mức dùng 100%. Từng năm, lệnh xuất nhân chúng với mức dùng của năm đó. Khoản loại `OpEx cố định` (bảo trì, hạ tầng) trả đủ mỗi năm, không nhân.
   - Từ đó lệnh xuất ra tổng chi phí, lợi ích ròng, NPV, ROI và số tháng hoàn vốn cho ba kịch bản.

## Xuất file

```powershell
pnpm output
```

- Lệnh này đồng bộ phần tự sinh, rồi ghi file vào `docs/output/_export/`. Thư mục này không commit.
- Muốn xuất một sản phẩm thì ghi thêm mã: `pnpm output D02`.
- `pnpm output --final` sẽ dừng lại nếu còn bất kỳ lỗi nào trong các lỗi sau. Chạy lệnh này trước khi nộp.
  - còn ô `[ĐIỀN: …]`;
  - chưa chốt `commit`;
  - có biến `{{…}}` lạ;
  - ảnh hỏng, hoặc thiếu file ghép;
  - phần tự sinh đã cũ so với code;
  - slide quá 10 trang.
- Chỉ các file `.md` ngay trong `docs/output/` được xuất. README và các file trong `assets/` thì không. Các file từ D02 đến D08 còn được in thành bản PDF bằng `pnpm output:final` (mục dưới).
- Lần đầu chạy, cần cài trình duyệt để vẽ sơ đồ và in PDF: `npx playwright install chromium`. Máy đã từng chạy `pnpm e2e` thì có sẵn rồi.

## Bản nộp cho ban tổ chức (`final/`)

Ban tổ chức đọc bản PDF tiếng Anh trong [final/](final/). Thư mục này chỉ chứa PDF, không chứa `.md`.

| Bản nháp (nguồn) | Bản nộp |
| --- | --- |
| `D02. BRD.md` | `final/D02 BRD.pdf` |
| `D03. BUSINESS_FLOW.md` | `final/D03 Business Flow.pdf` |
| `D04. USE_CASES.md` | `final/D04 Use Cases.pdf` |
| `D05. WIREFRAMES.md` | `final/D05 Wireframes.pdf` |
| `D06. SEQUENCE.md` | `final/D06 Sequence Diagrams.pdf` |
| `D07. API_SPEC.md` | `final/D07 API Specification.pdf` |
| `D08. PROMPT_ENGINEERING.md` | `final/D08 Prompt Engineering.pdf` |

Các bản nháp này viết bằng tiếng Anh và chính là nội dung bản nộp. D02 khớp từng chữ với file BRD Word của đội (chỉ nội dung; dáng trang là của Biziness), "[BRD] HACK4BIZ COMPETITION 2026". Sửa file Word thì sửa luôn `D02. BRD.md`.

### Cách làm

1. Sửa chữ, bảng hay sơ đồ ngay trong bản nháp.
2. In ra PDF:

   ```powershell
   pnpm output:final
   ```

   Muốn in một sản phẩm thì ghi thêm mã: `pnpm output:final D04`.

   D05 dùng ảnh chụp tiếng Anh trong [assets/screens/d05/](assets/screens/d05/). Sau khi thay ảnh, chạy `pnpm output:final D05 --final` để in lại. [ASM §8-D5](../0.%20ASSIGNMENT.md:153)

   Bảng endpoint của D07 tự sinh từ code. Lệnh in không tự đồng bộ bảng này, nên đổi API thì chạy `pnpm output D07` trước rồi mới in.
3. Mở PDF ra xem lại.
4. Trước khi nộp, chạy bản kiểm chặt. Lệnh này không in nếu còn ô `[ĐIỀN: …]`:

   ```powershell
   pnpm output:final --final
   ```

- Bản nộp chỉ có PDF. Lệnh này không làm `.docx`.
- `pnpm output` vẫn chạy như cũ. Trong `_export/`, PDF trong `final/` thay cho PDF tự sinh.

### Luật nội dung

`pnpm output:final` dừng, không in, nếu bản nháp vi phạm một luật dưới đây. `pnpm output:check` và `pnpm output --final` cũng kiểm các luật này. Khối code (` ``` `) và code trong dòng (`` ` ``) thì không kiểm.

- Không trích dẫn đề: không `ASM`, không `§…`.
- Không link tới file trong repo, ví dụ `../5.%20USER_FLOW.md`, vì ban tổ chức không mở được. Viết thành câu. Link `https://` thì giữ được.
- Không có gợi ý cho đội (`> 💡`).
- Không có tên bảng, cột hay biến kiểu `snake_case` ngoài code. Thay bằng câu thường.
- Biến `{{…}}` phải có trong [00. SUBMISSION.md](00.%20SUBMISSION.md). Ảnh phải có file.

Ô `[ĐIỀN: …]` còn lại không chặn `pnpm output:final`. PDF vẫn in, ô đó được tô vàng để đội thấy chỗ còn thiếu. Chỉ `pnpm output:final --final` và `pnpm output --final` mới dừng khi còn ô này. Một biến chưa có giá trị cũng tính là ô `[ĐIỀN]`:
- biến trong `00. SUBMISSION.md` còn để `[ĐIỀN]`;
- biến `{{bc.…}}` khi bảng "Đầu vào" của `BUSINESS_CASE.md` còn ô chưa là số ở kịch bản đó. Lúc này PDF in `[ĐIỀN: business case, kịch bản …]` thay cho con số. Lý do: ô trống bị tính là 0, nên CapEx, ROI, thời gian hoàn vốn ra sẽ sai mà trông như số thật.

Lệnh chỉ cảnh báo, vẫn in, trong ba trường hợp:
- gặp mã nội bộ: mã hồ sơ `SME…`, mã sản phẩm `P-…`. Chỉ giữ khi ban tổ chức dùng đúng mã đó, như ba kịch bản bắt buộc SME0009, SME1091, SME0007 và sản phẩm P-VPB-REV trong D02. Mã do chính tài liệu định nghĩa, như `BR-01`, `UC-03`, thì không bị cảnh báo;
- gặp từ tiếng Việt ngoài bộ từ cố định, ví dụ "cấp tín dụng" thay bằng "quyết định cho vay", "chi trọng yếu" bằng "khoản chi lớn". "Phê duyệt", "được vay", "giải ngân" cũng bị cảnh báo: chỉ giữ khi câu không hứa khoản vay;
- bản nháp được sửa sau PDF của nó, tức là chưa in lại.

Giọng văn: câu ngắn, chủ động, kết quả trước, lý do sau. Gọi tuần bằng ngày ("week of 24/12–30/12"), không gọi "T4". Không hứa khoản vay được duyệt, giải ngân hay ký: Bizziz tư vấn, chuyên viên VPBank duyệt lời tư vấn.

### Hình thức

Lệnh tự dàn trang theo mục Print, phần "Tài liệu A4", của design system [Biziness](https://claude.ai/artifact/GLBSL3DJFmoKZT2yFUmgZ8). Không cần chỉnh tay. Quy tắc cho người đọc nằm trong [final/README.md](final/README.md).
- **Đầu mỗi trang:** logo Biziness bên trái, logo Hack4Biz × VPBank bên phải, một gạch mảnh bên dưới. File logo nằm trong [assets/brand/](assets/brand/), chép từ design system. Không vẽ lại, không đổi màu.
- **Trang đầu:** dòng mã sản phẩm có chấm vàng Saffron, rồi tiêu đề lấy từ dòng `# ` đầu tiên của file (bỏ phần "D03."). Dưới tiêu đề là `topic`, kèm `team` nếu đã điền.
- **Chữ:** tiêu đề màu Iris `#6043D4`, font Newsreader nếu máy có cài, nếu không thì Cambria. Không dùng Georgia, vì Georgia trên Windows vỡ dấu tiếng Việt chồng. Chữ thân dùng Arial 10,5pt. Số trong bảng căn phải, font mono.
- **Bảng:** hàng tiêu đề nền `iris-100`, viền `graphite-300`. Ô còn thiếu tô vàng `saffron-100`. Mã như `BR-01`, `US-09` không bị ngắt dòng ở dấu gạch.
- **Khối:** trích dẫn `>` và `<div class="note">` là khung `surface` viền mảnh. `<div class="formula">` cho công thức.
- **Chân trang:** "Biziness · tiêu đề" và số trang "n / N".
- **Sơ đồ:** nằm trong khung viền mảnh, không bị cắt qua hai trang.

### Sơ đồ, hình và trang ngang

- Bọc một phần trong `<div class="wide">` thì phần đó in trên trang A4 ngang. D02 dùng cho hai sơ đồ quy trình ở C1 và C2.
- Một dòng `<!-- page -->` (hoặc `<!-- trang mới -->`) đẩy phần sau nó sang trang mới. In ra, xem PDF, rồi mới đặt.
- Màu trong `classDef` của sơ đồ mermaid và trong `figures.css` lấy theo token. Đổi màu thì sửa luôn câu chú giải màu trong bài.

  | Vai trò | Nền | Viền | Token |
  | --- | --- | --- | --- |
  | Người làm, điểm đau | `#FBF0D6` | `#8A5A00` | `accent-subtle`, `accent-text` |
  | AI (LLM) | `#ECE9FB` | `#6043D4` | `iris-subtle`, `iris` |
  | Luật tính toán (code) | `#E6F0E7` | `#2F7A4B` | `success-subtle`, `success` |
  | Bảo vệ bắt buộc | `#E5EBF3` | `#3E6496` | `info-subtle`, `info` |
  | Hệ thống | `#ECE9E3` | `#837F78` | `surface-sunken`, `border-strong` |
  | Hậu quả, thiệt hại | `#F6E6E1` | `#B8483A` | `danger-subtle`, `danger` |
  | Ngoài MVP | `#FFFFFF`, viền đứt | `#B5B1A8` | `graphite-400` |
- Hình vẽ tay nằm trong [assets/figures/](assets/figures/): mỗi hình là một trang `.html` dùng chung `figures.css`. Sơ đồ có mũi tên nạp thêm `connectors.js`, mũi tên khai báo trong `window.LINKS`. Sửa trang `.html` rồi chụp lại thành `.png` cùng tên:

  ```powershell
  pnpm output:figures
  ```

  Muốn chụp một số hình thì ghi thêm một phần tên của chúng: `pnpm output:figures brd-c2`.

### Riêng D01 và business case

D01 là slide, nộp bằng `.pptx`. Business case nộp bằng `.xlsx`. Cứ xuất bản tự sinh ra, làm đẹp trong PowerPoint hoặc Excel nếu cần, rồi đặt vào [final/](final/) với tên bắt đầu bằng mã sản phẩm, ví dụ `D01 Project Overview.pptx`.
- Từ đó, lệnh xuất dùng file trong `final/` thay cho bản tự sinh.
- Nếu file `.md` nguồn được sửa sau file đó, lệnh xuất sẽ cảnh báo, để hai bản không lệch nhau.

D01 hiện là bản tự sinh, chưa sửa tay. Slide theo branding Biziness như các PDF: wordmark và logo Hack4Biz × VPBank trên mỗi slide, tiêu đề Cambria màu Iris, số trang "n / N". Bốn hình của slide là `assets/figures/d01-*.html`, chụp bằng `pnpm output:figures d01`; hình màn hình lấy từ `assets/screens/`. Muốn xuất lại D01 sau khi sửa `D01. SLIDES.md`:

1. Xóa `final/D01 Project Overview.pptx`, vì lệnh xuất dùng file trong `final/` thay cho bản tự sinh.
2. Chạy `pnpm output D01`.
3. Chép `_export/D01-Project-Overview.pptx` vào `final/` với tên `D01 Project Overview.pptx`.

## Quy ước

- Giữ các link trace về đề theo [AGENT.md](../../AGENT.md). Trong file xuất từ `docs/output/`, chúng chỉ còn là chữ, ví dụ `§8-D1`. Muốn ẩn hẳn thì đặt `show_trace` = `no` trong [00. SUBMISSION.md](00.%20SUBMISSION.md). Bản PDF in ra `final/` bỏ các link này. Với D05, để trace trong chú thích HTML của bản nháp.
- Số liệu của khách hàng và của phương án lấy từ app hoặc engine, không tính tay.
- Số liệu thị trường phải ghi nguồn và ngày, và tách riêng khỏi số liệu lấy từ bộ dữ liệu [ASM §Crit-BA](../0.%20ASSIGNMENT.md:188).
