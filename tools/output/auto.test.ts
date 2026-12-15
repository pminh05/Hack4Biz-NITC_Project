import { describe, expect, it } from 'vitest';
import { paramsTable, parseEnv, rationale, showValue } from './auto.ts';

const SRC = `export const DEFAULTS: Params = {
  // Buffer days. [ASM §6.2-Forecast]
  bufferDays: 14,
  // Score weights | split.
  w: { cover: 0.34, cost: 0.36 },
  // New one.
  fresh: 'cic',
};`;

describe('params', () => {
  it('keeps the team rationale by key; new params get a blank', () => {
    const old = '| Tham số | Giá trị | Ý nghĩa | Lý do / nguồn |\n| --- | --- | --- | --- |\n| `bufferDays` | 10 | cũ | Hai tuần chi phí, theo RM phỏng vấn 12/2026 |\n| `gone` | 1 | x | y |';
    const out = paramsTable(SRC, { bufferDays: 14, w: { cover: 0.34, cost: 0.36 }, fresh: 'cic' }, rationale(old));
    expect(out.split('\n').slice(2)).toEqual([
      '| `bufferDays` | 14 | Buffer days. [ASM §6.2-Forecast] | Hai tuần chi phí, theo RM phỏng vấn 12/2026 |',
      '| `w` | cover 0,34 · cost 0,36 | Score weights \\| split. | [ĐIỀN: lý do, nguồn] |',
      '| `fresh` | `cic` | New one. | [ĐIỀN: lý do, nguồn] |',
    ]);
  });
  it('shows values the way the team reads them', () => {
    expect([showValue(30_000_000), showValue(0.005), showValue(''), showValue([0.15, 1])]).toEqual(['30.000.000', '0,005', '(trống)', '0,15 · 1']);
  });
});

it('reads KEY=VALUE lines of .env.example', () => {
  expect(parseEnv('# c\nLLM_MODEL=a/b:free\nEMPTY=\n  LLM_TEMPERATURE = 0.2')).toEqual({ LLM_MODEL: 'a/b:free', EMPTY: '', LLM_TEMPERATURE: '0.2' });
});
