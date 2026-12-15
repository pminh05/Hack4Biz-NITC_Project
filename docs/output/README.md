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
| [§8-D5](../0.%20ASSIGNMENT.md:153) | Wireframe / UI Mockup | [D05. WIREFRAMES.md](D05.%20WIREFRAMES.md) + [assets/screens/](assets/screens/) | `.pdf`, `.docx` |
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
   - OpEx và Lợi ích ghi theo năm, ở mức dùng 100%. Từng năm, lệnh xuất nhân chúng với mức dùng của năm đó.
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
- Chỉ các file `.md` ngay trong `docs/output/` được xuất. README trong `final/` và `assets/` thì không.
- Lần đầu chạy, cần cài trình duyệt để vẽ sơ đồ và in PDF: `npx playwright install chromium`. Máy đã từng chạy `pnpm e2e` thì có sẵn rồi.

## Muốn làm bằng PowerPoint, Word hay Canva

Cứ xuất bản .pptx hoặc .docx ra, rồi làm đẹp trong PowerPoint, Word hoặc Canva. Làm xong, đặt file vào [final/](final/) với tên bắt đầu bằng mã sản phẩm, ví dụ `D01 Project Overview.pptx`.
- Từ đó, lệnh xuất dùng file trong `final/` làm bản nộp, thay cho bản tự sinh.
- Nếu file `.md` được sửa sau file trong `final/`, lệnh xuất sẽ cảnh báo, để hai bản không lệch nhau.

## Quy ước

- Giữ các link trace về đề theo [AGENT.md](../../AGENT.md). Trong file nộp, chúng chỉ còn là chữ, ví dụ `§8-D1`. Muốn ẩn hẳn thì đặt `show_trace` = `no` trong [00. SUBMISSION.md](00.%20SUBMISSION.md).
- Số liệu của khách hàng và của phương án lấy từ app hoặc engine, không tính tay.
- Số liệu thị trường phải ghi nguồn và ngày, và tách riêng khỏi số liệu lấy từ bộ dữ liệu [ASM §Crit-BA](../0.%20ASSIGNMENT.md:188).
