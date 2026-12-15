import { describe, expect, it } from 'vitest';
import {
  BLANK,
  dropTrace,
  expandIncludes,
  exportLinks,
  hintMask,
  MARK_OFF,
  MARK_ON,
  markBlanks,
  rebaseLinks,
  removeHints,
  stripComments,
  substituteVars,
} from './text.ts';

const on = (s: string) => `${MARK_ON}${s}${MARK_OFF}`;

describe('blanks', () => {
  it('finds every [ĐIỀN: …]', () => {
    expect('a [ĐIỀN: số] b [ĐIỀN: nguồn, ngày]'.match(BLANK)).toEqual(['[ĐIỀN: số]', '[ĐIỀN: nguồn, ngày]']);
  });
  it('marks blanks in prose only, not in code', () => {
    const md = 'x [ĐIỀN: a] `[ĐIỀN: b]`\n```\n[ĐIỀN: c]\n```';
    expect(markBlanks(md)).toBe(`x ${on('[ĐIỀN: a]')} \`[ĐIỀN: b]\`\n\`\`\`\n[ĐIỀN: c]\n\`\`\``);
  });
});

describe('hints', () => {
  it('drops the whole quote that starts with 💡, and the blank line it leaves', () => {
    const md = 'a\n\n> 💡 gợi ý\n> tiếp\n\nb\n\n> trích dẫn thật\n> 💡 không phải gợi ý';
    expect(removeHints(md)).toBe('a\n\nb\n\n> trích dẫn thật\n> 💡 không phải gợi ý');
  });
  it('leaves code alone', () => {
    expect(hintMask(['```', '> 💡 x', '```'])).toEqual([false, false, false]);
  });
});

describe('variables', () => {
  const vars = { team: 'Vona', commit: 'abc1234' };
  it('substitutes known keys everywhere, code included', () => {
    expect(substituteVars('Đội {{team}}\n```\ngit checkout {{ commit }}\n```', vars).text).toBe('Đội Vona\n```\ngit checkout abc1234\n```');
  });
  it('marks unknown keys in prose, leaves them in fenced code, and reports them', () => {
    const r = substituteVars('a {{nope}}\n```\n{{x}}\n```', vars);
    expect(r.text).toBe(`a ${on('{{nope}}')}\n\`\`\`\n{{x}}\n\`\`\``);
    expect(r.unknown).toEqual(['nope']);
  });
});

describe('include', () => {
  const files: Record<string, string> = {
    'D04.md': '# D04\n\n> 💡 hint\n\n## UC-01\n\ntext',
    'loop.md': '<!-- include: loop.md -->',
  };
  const read = (n: string) => files[n] ?? null;
  it('puts the file under the nearest heading above, hints removed', () => {
    expect(expandIncludes('# BRD\n\n## 4. Yêu cầu\n\n<!-- include: D04.md -->', read)).toBe('# BRD\n\n## 4. Yêu cầu\n\n### D04\n\n#### UC-01\n\ntext');
  });
  it('without a heading above, the file keeps level 1', () => {
    expect(expandIncludes('<!-- include: D04.md -->', read)).toBe('# D04\n\n## UC-01\n\ntext');
  });
  it('marks a missing file or a loop instead of failing', () => {
    expect(expandIncludes('<!-- include: none.md -->', read)).toBe(on('[không ghép được: none.md]'));
    expect(expandIncludes('<!-- include: loop.md -->', read)).toBe(on('[không ghép được: loop.md]'));
  });
});

describe('links for judges', () => {
  const asm = '../0.%20ASSIGNMENT.md';
  it('turns trace links into their code, drops "ASM "', () => {
    expect(exportLinks(`Bước [ASM §6.2](${asm}:109), [§AppC](${asm}:247).`, true)).toBe('Bước §6.2, §AppC.');
  });
  it('removes trace links and tidies what is left when show_trace is no', () => {
    expect(exportLinks(`Tính B(k) [ASM §AppA-RefCash](${asm}:216).`, false)).toBe('Tính B(k).');
    expect(exportLinks(`a ([ASM §2](${asm}:32), [§AppC](${asm}:247)) b`, false)).toBe('a b');
    expect(exportLinks(`- [ASM §8](${asm}:145) Câu`, false)).toBe('- Câu');
    expect(exportLinks(`| [§8-D1](${asm}:149) | Slide |`, false)).toBe('| | Slide |');
    expect(dropTrace(`x, [ASM §9](${asm}:175), y`)).toBe('x, y');
  });
  it('repo links become text; web links and images stay', () => {
    const md = '[PROBLEMS](../2.%20PROBLEMS.md) [web](https://vpbank.com.vn) ![ảnh](assets/a.png) `[x](y.md)`';
    expect(exportLinks(md, true)).toBe('PROBLEMS [web](https://vpbank.com.vn) ![ảnh](assets/a.png) `[x](y.md)`');
  });
  it('rebases relative links for the root README', () => {
    expect(rebaseLinks('[a](../../DEPLOY.md) [b](#x) [c](https://e.com)', (h) => `R/${h}`)).toBe('[a](R/../../DEPLOY.md) [b](#x) [c](https://e.com)');
  });
});

it('strips HTML comments outside code', () => {
  expect(stripComments('a<!-- x -->b\n```\n<!-- keep -->\n```')).toBe('ab\n```\n<!-- keep -->\n```');
});
