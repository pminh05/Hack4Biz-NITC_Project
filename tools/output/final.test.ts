import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { filterSubmissions, isPrinted, prepareSubmission, splitTitle, submissionIssues, submissions } from './final.ts';
import { MARK_OFF, MARK_ON } from './text.ts';

const issues = (md: string, vars: Record<string, string> = {}) =>
  submissionIssues('D03. X.md', md, vars, tmpdir()).map((i) => `${i.level}:${i.line}`);

describe('final/ submissions', () => {
  it('finds printable drafts and names their PDFs in final/', () => {
    const dir = mkdtempSync(join(tmpdir(), 'final-'));
    mkdirSync(join(dir, 'final'));
    for (const f of ['README.md', 'D03. BUSINESS_FLOW.md', 'D05. WIREFRAMES.md', 'D06. SEQUENCE.md', 'D02. BRD.md']) writeFileSync(join(dir, f), '');
    const subs = submissions(dir);
    expect(subs.map((s) => [s.name, s.code, s.label])).toEqual([
      ['D02. BRD.md', 'D02', 'BRD'],
      ['D03. BUSINESS_FLOW.md', 'D03', 'Business Flow'],
      ['D05. WIREFRAMES.md', 'D05', 'Wireframes'],
      ['D06. SEQUENCE.md', 'D06', 'Sequence Diagrams'],
    ]);
    expect(subs[1]!.pdf).toBe(join(dir, 'final', 'D03 Business Flow.pdf'));
    expect(filterSubmissions(subs, ['D3']).map((s) => s.code)).toEqual(['D03']);
    expect(filterSubmissions(subs, ['D05'])[0]?.pdf).toBe(join(dir, 'final', 'D05 Wireframes.pdf'));
    expect(filterSubmissions(subs, ['D4'])).toHaveLength(0);
  });
  it('knows the PDFs it prints', () => {
    expect(isPrinted(join('x', 'final', 'D02 BRD.pdf'))).toBe(true);
    expect(isPrinted('D01 Project Overview.pptx')).toBe(false);
  });
});

describe('what a submission may not hold', () => {
  it('passes plain text, external links, known variables and code', () => {
    expect(issues('# D03. Luồng\n\nXem [app](https://x.vn), {{team}}.\n\n```\nASM §8 user_id\n```\n`§8`', { team: 'A' })).toEqual([]);
  });
  it('stops citations, team hints, repo links and snake_case; warns on internal codes', () => {
    const md = [
      'Theo đề [ASM §8](../0.%20ASSIGNMENT.md:145).', // 1 trace
      '> 💡 Giám khảo tìm…', // 2 hint
      'Xem [5. USER_FLOW](../5.%20USER_FLOW.md).', // 3 repo link
      'Sản phẩm P-WC01 cho SME-001.', // 4 internal codes
      'Cột due_date trong bảng.', // 5 snake_case
    ].join('\n');
    expect(issues(md)).toEqual(['error:1', 'error:2', 'error:3', 'warn:4', 'error:5']);
  });
  it('counts a blank as strict, an unknown variable and a missing image as errors, an old term as a warning', () => {
    expect(issues('[ĐIỀN: số]\n{{nope}}\n![a](nope.png)\nkhông dùng cấp tín dụng')).toEqual(['strict:1', 'error:2', 'error:3', 'warn:4']);
  });
  it('counts a variable still blank as a blank, and reads no snake_case in a variable name', () => {
    expect(issues('Đội {{team}}, mã {{repo_url}}.', { team: '[ĐIỀN: tên đội]', repo_url: 'https://x.vn' })).toEqual(['strict:1']);
  });
});

describe('printing a submission', () => {
  it('turns <!-- trang mới --> into a page break, drops other comments, marks blanks', () => {
    const md = prepareSubmission('a\n<!-- trang mới -->\n<!-- note -->\n[ĐIỀN: x]', {});
    expect(md).toBe(`a\n<div class="page-break"></div>\n\n${MARK_ON}[ĐIỀN: x]${MARK_OFF}`);
  });
  it('reads <!-- page --> as a page break too', () => {
    expect(prepareSubmission('a\n<!-- page -->\nb', {})).toBe('a\n<div class="page-break"></div>\nb');
  });
  it('reduces a stray repo link to its text and keeps an external one', () => {
    expect(prepareSubmission('[file](../a.md) [web](https://a.vn)', {})).toBe('file [web](https://a.vn)');
  });
  it('keeps BR-01, US-09 whole in a table cell, not inside code or a diagram', () => {
    const out = prepareSubmission('| BR-01 | UC-03, US-01 | `BR-02` |\n\n```mermaid\nA["UC-04"]\n```', {});
    expect(out).toContain('<span class="nw">BR-01</span>');
    expect(out).toContain('<span class="nw">UC-03</span>, <span class="nw">US-01</span>');
    expect(out).toContain('`BR-02`');
    expect(out).toContain('A["UC-04"]');
  });
  it('takes the first # heading for the cover, without its code', () => {
    expect(splitTitle('# D03. Luồng nghiệp vụ\n\nThân bài\n## 1. Mục')).toEqual({ title: 'Luồng nghiệp vụ', body: 'Thân bài\n## 1. Mục' });
    expect(splitTitle('```\n# not a title\n```')).toEqual({ title: '', body: '```\n# not a title\n```' });
  });
});
