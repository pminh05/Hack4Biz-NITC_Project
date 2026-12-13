# AGENTS.md: Vona · Hack4Biz Round 2, Topic 1 (VPBank)

Đề bài là nguồn sự thật cho mọi việc trong repo này. Trước khi làm bất cứ việc gì, đọc toàn văn đề: [docs/0. ASSIGNMENT.md](docs/0.%20ASSIGNMENT.md) (đã có trong context thì không cần đọc lại).

## Trace mọi việc về đề

Mỗi hành động và mỗi output đều **trace** về một mã `§…` trong đề (bảng mã ở đầu file đề). Trong markdown, mỗi mã là một **link** bấm được, mở đúng dòng định nghĩa mã đó trong đề:

- **Đích link** = `<file đề>:<số dòng>`. Ô xem file của app nhảy theo số dòng, không theo `#anchor`. Số dòng là dòng chứa `<a id="asm-…">` của mã đó (anchor = `asm-` + mã bỏ `§`, viết thường, `.` đổi thành `-`; dải `§2-Q1…Q5` trỏ mã đầu). Không tự đếm dòng: chạy `python tools/check_trace_links.py --fix` để điền và cập nhật số dòng.
- **Đường dẫn** tương đối, tính từ file chứa link; khoảng trắng viết `%20`. Từ `docs/`: `0.%20ASSIGNMENT.md:114`. Từ gốc repo: `docs/0.%20ASSIGNMENT.md:114`.
- **Nhiều mã:** mỗi mã một link, chữ `ASM` ở link đầu. Viết link dạng markdown thường, ngoài backtick, để nó bấm được:

```md
[ASM §6.2-Forecast](docs/0.%20ASSIGNMENT.md:114), [§AppA-RefCash](docs/0.%20ASSIGNMENT.md:216)
```

Theo loại output:

- **Tài liệu markdown** (`docs/`, README, prompt doc, glossary): mỗi yêu cầu, tham số, kết luận mang mã dạng link. Tham chiếu tới file khác trong repo (dữ liệu, tài liệu thô, doc khác) cũng là link tương đối.
- **Kế hoạch, trả lời trong chat:** mỗi bước mang mã dạng link, đường dẫn tính từ gốc repo, ví dụ "Tính B(k) theo tuần [ASM §AppA-RefCash](docs/0.%20ASSIGNMENT.md:216)".
- **Code, commit, PR, file .docx/.pptx:** mã dạng chữ, vì ở đó link không bấm được. Code: `# [ASM §AppA-9] no matching funding source`. Dòng cuối commit: `Refs: ASM §6.2-Forecast, §AppA-RefCash`.

Một việc chỉ xong khi mọi output mang mã và `python tools/check_trace_links.py` báo 0 lỗi (lệnh tìm mã chưa thành link, link sai file, anchor không tồn tại). Mã không có anchor trong đề là mã sai: sửa mã, giữ nguyên đề. Việc không trace được về mục nào của đề là dấu hiệu lệch hướng: dừng lại, nói rõ cho người dùng và hỏi trước khi làm tiếp.

## Tự gọi skill theo ngữ cảnh

Người dùng hay quên gõ slash. Nhận ra ngữ cảnh thì gọi skill luôn bằng cơ chế nạp skill của agent (đọc `.skills/<tên>/SKILL.md` nếu agent không có công cụ nạp skill), nói một dòng đã gọi gì. Skill nằm ở `.skills/`; danh sách và vai trò: [SKILLS_GUIDE.md](SKILLS_GUIDE.md).

| Ngữ cảnh trong prompt | Gọi |
| --- | --- |
| Plan, thiết kế, chốt rule/tham số/phương án, "nên làm sao" | `grilling` (tương đương `/grill-me`) trước khi làm |
| Quyết định cần lưu lại, thuật ngữ mới | `grilling` + `domain-modeling` (tương đương `/grill-with-docs`) |
| Người dùng không hiểu, "nói lại" | trình bày lại bằng tiếng Anh đơn giản, dùng thuật ngữ trong glossary (tương đương `/wait-what`) |
| Viết logic eligibility, cash position | `tdd`, kiểm theo practice set |
| Bug, lỗi, sai số | `diagnosing-bugs` |
| User story, acceptance criteria | `user-stories` |
| Sơ đồ flow, sequence | `mermaid-diagrams` |
| API spec | `openapi-spec-generation` |
| Prompt của agent | `ai-prompt-engineering-safety-review` |
| UI, màn hình | `frontend-design` |
| Biểu đồ | `data-visualization`, `create-viz` |
| Khám phá và kiểm dữ liệu CSV | `explore-data`, `validate-data` |
| Chạy thử app, 4 tình huống | `webapp-testing` |

Skill dạng lệnh (`to-spec`, `to-tickets`…) không tự chạy: nhắc người dùng gọi tên skill đó khi ngữ cảnh khớp.

## Đích đến

- MVP trả lời 5 câu hỏi [ASM §2-Q1…Q5](docs/0.%20ASSIGNMENT.md:40) cho hành trình vốn lưu động, chủ yếu bước 2–5 [ASM §AppC](docs/0.%20ASSIGNMENT.md:247). Phạm vi gọn, tập trung; một nền tảng quản lý tài chính toàn diện là ngoài đề [ASM §2](docs/0.%20ASSIGNMENT.md:32).
- 4 tình huống SME0009, SME1091, SME0007 + 1 tự chọn chạy end-to-end trong MVP, README và video [ASM §7](docs/0.%20ASSIGNMENT.md:132).
- 11 deliverables, hạn 23:59 ngày 23/12/2026 [ASM §8](docs/0.%20ASSIGNMENT.md:145), [§9](docs/0.%20ASSIGNMENT.md:175).

## Ràng buộc cứng

- Thứ tự nguồn: clarifications log > đề > gói dữ liệu. Chỗ mơ hồ: ghi giả định nhất quán, gắn nhãn `ASSUMPTION`, đề xuất hỏi kênh Q&A [ASM §9](docs/0.%20ASSIGNMENT.md:175).
- 10 điều kiện Phụ lục A áp dụng nguyên văn; muốn nới thì gắn nhãn "business assumption" hoặc "hypothetical product proposal" [ASM §5.2](docs/0.%20ASSIGNMENT.md:89), [§AppA](docs/0.%20ASSIGNMENT.md:199).
- Phạm vi theo `pham_vi_tu_van`: market case là cố vấn trung lập trên catalogue thị trường và kèm phương án VPBank; VPBank case chỉ dùng sản phẩm VPBank [ASM §5.1](docs/0.%20ASSIGNMENT.md:81), [§6.3](docs/0.%20ASSIGNMENT.md:118).
- Thâm hụt thực tế B(k) hiển thị tách khỏi buffer của team [ASM §6.2-Forecast](docs/0.%20ASSIGNMENT.md:114), [§AppA-RefCash](docs/0.%20ASSIGNMENT.md:216).
- Mọi luồng có đủ 5 bảo vệ: RM duyệt trước khi tới khách, consent CIC, che dữ liệu cá nhân, con số truy được nguồn, và output chỉ là tư vấn: không ngụ ý khoản vay được duyệt, không giải ngân, giao dịch hay ký [ASM §6.4](docs/0.%20ASSIGNMENT.md:122).
- Dữ liệu mỗi khách tách biệt theo case [ASM §Crit-Penalty](docs/0.%20ASSIGNMENT.md:193).
- Prompt Engineering Document luôn khớp code agent [ASM §8-D8](docs/0.%20ASSIGNMENT.md:156).

## Bản đồ repo

- Gói dữ liệu: [H4B S1_Round 2_Topic 1_dataset/ai-working-capital-financing/](H4B%20S1_Round%202_Topic%201_dataset/ai-working-capital-financing/). Đường dẫn `docs/…`, `samples/…` trong đề tính từ thư mục này. [practice_set/](H4B%20S1_Round%202_Topic%201_dataset/ai-working-capital-financing/practice_set/) theo đúng 10 điều kiện Phụ lục A, dùng để kiểm logic.
- Quyết định của team: [docs/1. KICKOFF.md](docs/1.%20KICKOFF.md), [docs/2. PROBLEMS.md](docs/2.%20PROBLEMS.md) (phân khúc, người dùng, case 4). Quyết định team nằm trong khung đề; khi mâu thuẫn, đề thắng.
- Thuật ngữ: [GLOSSARY.md](GLOSSARY.md).

<!-- ASTRYX:START -->
Astryx v0.7.23 · 178 components
CLI: run every command as `npx astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.
When asked to share a page as one file, run `astryx experimental export <page.tsx>`: the file opens anywhere and its controls work; `--reverse` gets the source back.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then tokens (var(--color-*|--spacing-*|--radius-*)). No raw hex/px. No StyleX/Tailwind compiler here — don't use xstyle/utility classes directly. Some templates use StyleX and need a compiler plugin; see `astryx docs styling-overview`.
- Palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app, never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page. Run `astryx theme add <slug>` to import; in code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any raw <div>/<span>, imported .css/@apply, or hardcoded #hex/px with the component or a token.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
