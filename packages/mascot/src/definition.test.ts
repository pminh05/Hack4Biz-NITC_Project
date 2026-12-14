import { describe, expect, it } from 'vitest';
import { validateAvatar } from 'open-bot-avatar';
import raw from './bizziz.json' with { type: 'json' };

describe('bizziz.json', () => {
  it('passes validateAvatar', () => {
    const result = validateAvatar(raw);
    expect(result.ok ? [] : result.errors).toEqual([]);
  });

  it('keeps one outline plus the strap slit and snap holes', () => {
    expect(raw.body.path.match(/M/g)).toHaveLength(3);
  });
});
