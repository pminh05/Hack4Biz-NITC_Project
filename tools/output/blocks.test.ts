import { describe, expect, it } from 'vitest';
import { autoBlocks, cells, fillAuto, keyValues, splitSlides, tables } from './blocks.ts';

describe('tables', () => {
  it('splits cells, keeping escaped pipes', () => {
    expect(cells('| `a` | x \\| y | |')).toEqual(['`a`', 'x | y', '']);
    expect(cells('not a row')).toBeNull();
  });
  it('reads key/value rows of 00. SUBMISSION', () => {
    const md = '| Khóa | Giá trị | Ghi chú |\n| --- | --- | --- |\n| `team` | Vona | x |\n| `commit` | [ĐIỀN: mã] | |\n| plain | no | |';
    const kv = keyValues(md);
    expect([...kv.keys()]).toEqual(['team', 'commit']);
    expect(kv.get('commit')).toEqual({ value: '[ĐIỀN: mã]', line: 3 });
  });
  it('ignores tables inside code', () => {
    expect(tables('```\n| a |\n| - |\n```')).toEqual([]);
  });
});

describe('auto blocks', () => {
  const md = 'a\n<!-- auto:api -->\nold\n<!-- /auto:api -->\nb';
  it('finds them and refills them', () => {
    expect(autoBlocks(md).blocks).toEqual([{ name: 'api', open: 1, close: 3, inner: 'old' }]);
    expect(fillAuto(md, () => 'new')).toBe('a\n<!-- auto:api -->\n\nnew\n\n<!-- /auto:api -->\nb');
  });
  it('reports an unclosed block', () => {
    expect(autoBlocks('<!-- auto:llm -->\nx').errors[0]!.msg).toContain('thiếu dòng đóng');
  });
});

describe('slides', () => {
  it('splits on --- outside code, takes the title and the notes', () => {
    const md = '# Mở đầu\n\n- a\n\nNote:\nnói gì\n\n---\n\n# Hai\n\n```\n---\n```\n\n---\n\n';
    const s = splitSlides(md);
    expect(s.map((x) => x.title)).toEqual(['Mở đầu', 'Hai']);
    expect(s[0]).toMatchObject({ body: '- a', notes: 'nói gì' });
    expect(s[1]!.body).toBe('```\n---\n```');
  });
  it('skips front matter at the top', () => {
    expect(splitSlides('---\nmarp: true\n---\n# A\n\nx').map((s) => s.title)).toEqual(['A']);
  });
});
