# @biz/mascot · Bizziz

Bizziz là một chiếc ví có mắt: thân ví, một tấm thẻ ló ra ở miệng ví, quai bấm bên phải. Hình dựng bằng [open-bot-avatar](https://github.com/DominikScholz/open-bot-avatar) (MIT, không phụ thuộc thư viện khác). Gói gồm hình đã qua kiểm ([src/bizziz.json](src/bizziz.json)), component React và bảng đổi sự kiện của app sang dáng của Bizziz.

| Vào | Ra |
| --- | --- |
| `stateFor(event, { shortfall })` | `{ state, mood }` |
| `<Bizziz state mood size />` | Bizziz động: chất liệu `flat`, `reducedMotion: "system"`, nhãn "Bizziz" |

```tsx
import { Bizziz, stateFor } from '@biz/mascot';

<Bizziz {...stateFor('analyzing')} size={56} />
```

## Bảng trạng thái

| `event` | Lúc nào | `state` | `mood` | Trace |
| --- | --- | --- | --- | --- |
| `overview` | Chào mừng, Tổng quan | `idle` | `happy` khi `shortfall === false`, còn lại `neutral` | [ASM §6.2-Forecast](../../docs/0.%20ASSIGNMENT.md:114) |
| `analyzing` | Đang chạy 10 bước | `working` | `neutral` | [ASM §6.2](../../docs/0.%20ASSIGNMENT.md:109) |
| `answering` | Chờ LLM trả lời trong chat | `thinking` | `neutral` | [ASM §2-Q1…Q5](../../docs/0.%20ASSIGNMENT.md:40) |
| `awaitingReview` | Chờ chuyên viên duyệt | `waiting` | `neutral` | [ASM §6.4-P1](../../docs/0.%20ASSIGNMENT.md:126) |
| `reviewed` | Chuyên viên đã duyệt lời tư vấn, không phải duyệt khoản vay | `done` | `happy` | [ASM §6.4-P2](../../docs/0.%20ASSIGNMENT.md:127) |
| `blocked` | Lỗi, guardrail chặn, thiếu đồng ý | `blocked` | `neutral` | [ASM §6.4-P3](../../docs/0.%20ASSIGNMENT.md:128) |

## Màu

Thân là `var(--vona-primary)`, mắt là `var(--vona-on-primary)`: token `primary` và `on-primary` trong [tokens.json](../../ref/prototype/vona/tokens.json). App phải khai hai biến này theo theme; component không có mã màu cứng. Khi màu là biến CSS, open-bot-avatar 0.5 không suy được màu các dải ruy băng của `working` và `done`, nên các dải dùng bảng màu ấm mặc định của thư viện.

## Lệnh

- `pnpm --filter @biz/mascot preview`: mở [preview.html](preview.html), 6 trạng thái ở 32, 64, 128 px; thêm `?theme=dark` để xem theme Than.
- `pnpm test`: `bizziz.json` qua `validateAvatar`, `stateFor` đúng bảng trên.
- `pnpm atom mascot --case SME0009`: in bảng sự kiện → dáng (khối không đọc hồ sơ).
- Sửa hình: theo skill [generate-avatar](../../.skills/generate-avatar/SKILL.md), kiểm bằng `validate.sh --strict` (cần bản checkout open-bot-avatar, đặt `AVATAR_REPO`).
