# P06 · Nền web

> **Tóm tắt.** Dựng app React + Vite với Astryx, khoác theme Vona. Phần nền gồm: thanh demo, hai khung (app khách và console), lớp gọi API có kiểu, file chữ tiếng Việt, và các thành phần dùng chung (số có nguồn, dòng miễn trừ, Bizziz). Các màn ở P08–P10 chỉ việc ráp vào.

Đợt 3, chạy song song với [P05](P05-orchestrator.md). Cần P01 và P02 xong. Đọc trước:
- [Luật chung](README.md#luật-chung-mọi-plan-đều-theo)
- Khối Astryx trong [AGENT.md](../../AGENT.md): bắt đầu từ template, không dùng `<div>`, màu đi qua theme
- Skill `.skills/frontend-design`
- [tpl_new.html](../../ref/prototype/tpl_new.html)
- Ảnh [Main-home](../../ref/prototype/screens/Main-home.html), [Main-rm](../../ref/prototype/screens/Main-rm.html)

## Làm gì, trong `apps/web`

1. **Khởi tạo.**
   - Vite + React + TypeScript; nạp `reset.css` và `astryx.css` ở file vào.
   - Vite proxy `/api` sang `API_PORT`.
   - Cổng lấy từ `WEB_PORT`.
2. **Theme Vona.**
   - Mở rộng `@astryxdesign/theme-neutral` bằng token trong [tokens.json](../../ref/prototype/vona/tokens.json): màu (sáng "Giấy" là mặc định, tối "Than"), chữ, khoảng cách, bo góc, bóng.
   - Làm theo `npx astryx docs theme`.
   - Không viết mã màu hoặc px cứng trong component.
3. **Thanh demo màu tối** như prototype:
   - chọn vai (Chủ doanh nghiệp, Kế toán, Chuyên viên VPBank, Vận hành);
   - chọn hồ sơ mẫu, nhãn có tên người và tình huống: lấy `PERSONA`, `CASE_LABEL` trong [main_logic.js](../../ref/prototype/main_logic.js);
   - nút đổi khung Điện thoại | Web;
   - nút Đặt lại (gọi `POST /demo/reset`).

   Vai và hồ sơ lưu trên URL, để quay video và mở lại đúng trạng thái. `?demo=0` thì ẩn thanh demo.
4. **Hai khung.**
   - App khách: khung điện thoại 390 khi chọn Điện thoại; web có thanh tab trên khi chọn Web. 4 tab: Tổng quan, Dòng tiền, Phương án, Hỏi Bizziz.
   - Console: thanh bên trái, phần đầu trang. Trên điện thoại thanh bên gập thành thanh trên.
   - Bố cục co giãn theo cỡ màn từ 390 đến 1440.
5. **Lớp gọi API** `src/api.ts`:
   - hàm có kiểu lấy từ `@biz/contracts`;
   - gửi kèm header `X-Role`;
   - đổi `ApiError` thành thông báo tiếng Việt;
   - một hook `useCase()` cho dữ liệu hồ sơ đang chọn, tự tải lại sau mỗi thao tác.
6. **`src/copy/vi.ts`.** Toàn bộ chữ khách thấy, chia theo màn. Chép từ prototype, giữ đúng giọng. P08–P10 sẽ thêm vào đây.
7. **Thành phần dùng chung.**
   - `<Num value={TracedNumber} />`: số có gạch chấm; bấm vào mở tấm "Con số này từ đâu?" hiện bảng, cột, dòng và cách tính [ASM §6.4-P5](../0.%20ASSIGNMENT.md:130).
   - `<Disclaimer />`: "Đây là tư vấn, chưa phải quyết định cấp tín dụng." [§6.4-P2](../0.%20ASSIGNMENT.md:127)
   - `<Bizziz />` lấy từ `@biz/mascot`.
   - `<Toast />`.
   - Biểu đồ cột tuần dùng SVG thuần, không thêm thư viện biểu đồ.
8. **Router.** Mỗi màn một đường dẫn, để P08–P10 thêm vào. Màn chưa làm hiện chỗ trống "Đang xây".

## Xong khi

- `pnpm dev` mở được app.
- Đổi vai, hồ sơ, khung chạy được.
- Theme đúng màu Vona khi so với ảnh prototype.
- `npx astryx doctor --built apps/web/dist` đạt.
- Test component: `<Num>` mở tấm nguồn; `<Disclaimer>` có mặt trong cả hai khung.
- Ảnh chụp 2 khung, ở 390 và 1440, để trong báo cáo cuối.
- Kiểm trace 0 lỗi.

## Không làm

Nội dung các màn (P08–P10). API thật (P07): khi API chưa có thì app báo "Không kết nối được máy chủ".
