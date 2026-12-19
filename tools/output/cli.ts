// `pnpm output [CODE…] [--final] [--dir <folder>]`, `pnpm output:final [CODE…] [--final]`, `pnpm output:check [--final]`,
// `pnpm output:screens`, `pnpm output:figures [NAME…]`.
// How the team uses it: docs/output/README.md. The 11 deliverables: [ASM §8].
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, report } from './check.ts';
import { exportAll } from './export.ts';
import { printFigures, figurePages } from './figures.ts';
import { buildSubmissions, checkSubmissions, filterSubmissions, submissionIssues, submissions } from './final.ts';
import { loadProject, syncAll } from './project.ts';
import { filterSources } from './sources.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const [cmd, ...args] = process.argv.slice(2);
const final = args.includes('--final');
const at = args.findIndex((a) => a === '--dir' || a.startsWith('--dir='));
const dirArg = at < 0 ? undefined : args[at]!.includes('=') ? args[at]!.split('=')[1] : args[at + 1];
const codes = args.filter((a, i) => !a.startsWith('--') && !(at >= 0 && i === at + 1));
// pnpm runs scripts from the repo root; a relative --dir is read from where the user typed the command.
const dir = dirArg ? resolve(process.env.INIT_CWD ?? process.cwd(), dirArg) : join(root, 'docs', 'output');
const show = (p: string) => relative(root, p).replaceAll('\\', '/') || '.';

async function main(): Promise<number> {
  if (cmd === 'screens') {
    const from = join(root, 'tests', 'e2e', 'screens', 'app');
    const pngs = existsSync(from) ? readdirSync(from).filter((f) => f.endsWith('.png')) : [];
    if (!pngs.length) {
      console.log(`Chưa có ảnh trong ${show(from)}. Chạy trước: pnpm e2e screens`);
      return 1;
    }
    const to = join(dir, 'assets', 'screens');
    mkdirSync(to, { recursive: true });
    for (const f of pngs) copyFileSync(join(from, f), join(to, f));
    console.log(`Đã chép ${pngs.length} ảnh vào ${show(to)}`);
    return 0;
  }
  if (!existsSync(dir)) throw new Error(`Không có thư mục ${dir}`);
  if (cmd === 'figures') {
    const pages = figurePages(dir, codes);
    if (!pages.length) throw new Error(`Không có trang .html nào trong ${show(join(dir, 'assets', 'figures'))}${codes.length ? ` khớp ${codes.join(' ')}` : ''}`);
    const written = await printFigures(pages);
    console.log(`Đã in ${written.length} hình:`);
    for (const w of written) console.log(`  ${show(w)}`);
    return 0;
  }
  if (cmd === 'check') {
    const p = loadProject(root, dir);
    const issues = [...check(p, filterSources(p.sources, codes)), ...checkSubmissions(p, filterSubmissions(submissions(dir), codes))];
    return report(issues, final) ? 1 : 0;
  }
  if (cmd === 'final') {
    // The submission PDFs: the drafts D02, D03, D04, D06, D07, D08 → final/<code> <Name>.pdf. Rule breaks stop it; a blank prints
    // highlighted (a draft to read), and stops it only with --final.
    const p = loadProject(root, dir);
    const subs = filterSubmissions(submissions(dir), codes);
    if (!subs.length) throw new Error(`Không có bản nháp nào để in (D02, D03, D04, D06, D07, D08) trong ${show(dir)}${codes.length ? ` khớp ${codes.join(' ')}` : ''}`);
    const issues = subs.flatMap((s) => submissionIssues(s.name, readFileSync(s.file, 'utf8'), p.vars, dir));
    if (issues.some((i) => i.level === 'error' || (final && i.level === 'strict'))) {
      report(issues, final);
      console.log('\nChưa in. Sửa các lỗi trên trong bản nháp rồi chạy lại.');
      return 1;
    }
    const { written, issues: met } = await buildSubmissions(p, subs);
    const errors = report([...issues, ...met], final);
    console.log(`\nĐã in ${written.length} PDF:`);
    for (const w of written) console.log(`  ${show(w)}`);
    if (issues.some((i) => i.level === 'strict')) console.log('Ô [ĐIỀN] còn lại được tô vàng trong PDF. Điền hết rồi mới nộp.');
    return errors ? 1 : 0;
  }
  if (cmd !== 'export') throw new Error(`Lệnh không có: ${cmd}. Dùng export, final, check hoặc screens.`);

  const changed = syncAll(loadProject(root, dir));
  if (changed.length) console.log(`Đồng bộ phần tự sinh: ${changed.join(', ')}`);
  const p = loadProject(root, dir); // reread after sync
  const sources = filterSources(p.sources, codes);
  if (!sources.length) throw new Error(`Không có file nào khớp ${codes.join(' ')}`);
  const issues = [...check(p, sources), ...checkSubmissions(p, filterSubmissions(submissions(dir), codes))];
  if (final && issues.some((i) => i.level === 'error' || i.level === 'strict')) {
    report(issues, true);
    console.log('\n--final: chưa xuất. Sửa các lỗi trên rồi chạy lại.');
    return 1;
  }
  const { written, issues: met } = await exportAll(p, sources);
  const errors = report([...issues, ...met], final);
  console.log(`\nĐã ghi ${written.length} file vào ${show(join(dir, '_export'))}:`);
  for (const w of written) console.log(`  ${w}`);
  return final && errors ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (e: Error) => {
    console.error(e.message);
    process.exit(1);
  },
);
