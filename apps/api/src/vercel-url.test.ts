import { describe, expect, it } from 'vitest';
import { originalUrl } from './vercel-url.ts';

describe('the URL behind the Vercel rewrite', () => {
  it('rebuilds a rewritten path and keeps the query', () => {
    expect(originalUrl('/api?__path=v1/cases/SME0009/health')).toBe('/api/v1/cases/SME0009/health');
    expect(originalUrl('/api?__path=v1/audit&caseId=SME0009')).toBe('/api/v1/audit?caseId=SME0009');
  });

  it('leaves an original URL as it is, minus __path', () => {
    expect(originalUrl('/api/v1/runs/r-1?caseId=SME0009&__path=v1/runs/r-1')).toBe('/api/v1/runs/r-1?caseId=SME0009');
    expect(originalUrl('/api/v1/cases')).toBe('/api/v1/cases');
  });
});
