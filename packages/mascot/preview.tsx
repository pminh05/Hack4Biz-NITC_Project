import { useState, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import tokens from '../../ref/prototype/vona/tokens.json' with { type: 'json' };
import { Bizziz, BIZZIZ_EVENTS, stateFor, type BizzizEvent } from './src/index.ts';

type Theme = 'light' | 'dark';
const SIZES = [32, 64, 128];
const WHEN: Record<BizzizEvent, string> = {
  overview: 'Chào mừng, Tổng quan (không thiếu tiền)',
  analyzing: 'Đang chạy 10 bước',
  answering: 'Chờ LLM trả lời trong chat',
  awaitingReview: 'Chờ chuyên viên duyệt',
  reviewed: 'Chuyên viên đã duyệt',
  blocked: 'Lỗi, guardrail chặn, thiếu đồng ý',
};

// Vona colors come straight from tokens.json, as --vona-<token>.
function vars(theme: Theme): CSSProperties {
  const out: Record<string, string> = {};
  for (const { name, value } of tokens.color.tokens) {
    if (typeof value === 'object') out[`--vona-${name}`] = value[theme];
  }
  return out as CSSProperties;
}

function Preview() {
  const [theme, setTheme] = useState<Theme>(location.search.includes('theme=dark') ? 'dark' : 'light');
  return (
    <main style={vars(theme)}>
      <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
        Theme: {theme === 'light' ? 'Giấy' : 'Than'}
      </button>
      <table>
        <thead>
          <tr>
            <th>Lúc nào</th>
            <th>stateFor</th>
            {SIZES.map((s) => <th key={s}>{s} px</th>)}
          </tr>
        </thead>
        <tbody>
          {BIZZIZ_EVENTS.map((event) => {
            const look = stateFor(event, { shortfall: false });
            return (
              <tr key={event}>
                <td>{WHEN[event]}</td>
                <td><code>{event} → {look.state}, {look.mood}</code></td>
                {SIZES.map((s) => <td key={s}><Bizziz {...look} size={s} /></td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Preview />);
