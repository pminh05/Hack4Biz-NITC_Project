# Biziness

Biziness là trợ lý vốn lưu động cho doanh nghiệp nhỏ và vừa. Trợ lý tên Bizziz:
- dự báo dòng tiền 26 tuần;
- báo trước tuần nào sắp thiếu tiền;
- so sánh các cách xoay vốn, có cả cách không cần vay;
- soạn sẵn danh sách giấy tờ.

Mọi lời tư vấn đều do chuyên viên VPBank xem lại trước khi tới khách [ASM §6.4-P1](docs/0.%20ASSIGNMENT.md:126). Bài làm cho Hack4Biz, Topic 1 [ASM §2](docs/0.%20ASSIGNMENT.md:32).

Bản chạy thật: https://biziness-six.vercel.app

## Cài và chạy

Cần Node 24 trở lên và pnpm 9.

```sh
pnpm install
cp .env.example .env    # điền OPENROUTER_API_KEY, hoặc đặt LLM_MODE=mock để chạy không cần LLM
pnpm dev                # API ở :8787, web ở http://localhost:5173
```

Khi `DATABASE_URL` để trống, app lưu dữ liệu ngay trên máy (PGlite) nên không cần Supabase. Cách đưa lên Vercel và Supabase xem trong [DEPLOY.md](DEPLOY.md).

App chạy bằng tiếng Anh. Muốn bản tiếng Việt, đặt `APP_LANG=vi` trong `.env` (API và web cùng đọc), rồi đặt lại dữ liệu demo. Giọng văn và từ cố định của bản tiếng Anh: [docs/8. ENGLISH_COPY.md](docs/8.%20ENGLISH_COPY.md).

Kiểm thử:
- `pnpm typecheck`
- `pnpm test`
- `pnpm e2e` (lần đầu chạy, cài trình duyệt trước bằng `npx playwright install chromium`)

Phần giả định, giới hạn và kiểm thử 4 tình huống đang được viết trong [docs/output/D10. README_TESTING.md](docs/output/D10.%20README_TESTING.md) và sẽ được thêm vào file này [ASM §8-D10](docs/0.%20ASSIGNMENT.md:158).

## Tài liệu

- Đề bài: [docs/0. ASSIGNMENT.md](docs/0.%20ASSIGNMENT.md)
- Kế hoạch build: [docs/plans/README.md](docs/plans/README.md)
- Hồ sơ nộp bài: [docs/output/](docs/output/README.md)
