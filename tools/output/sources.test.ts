import { describe, expect, it } from 'vitest';
import { codeOf, filterSources, finalTarget, slug, sourceOf } from './sources.ts';

describe('sources', () => {
  it('maps each file to its product and export name', () => {
    expect(sourceOf('D01. SLIDES.md')).toEqual({ name: 'D01. SLIDES.md', code: 'D01', stem: 'D01-Project-Overview', kind: 'slides' });
    expect(sourceOf('D10. README_TESTING.md')).toMatchObject({ stem: 'D10-README-Testing', kind: 'readme' });
    expect(sourceOf('BUSINESS_CASE.md')).toMatchObject({ code: 'BUSINESS_CASE', stem: 'Business-Case', kind: 'business-case' });
    expect(sourceOf('00. SUBMISSION.md').kind).toBe('vars');
    expect(sourceOf('Phụ lục đánh giá.md')).toMatchObject({ code: 'Phu-Luc-Danh-Gia', stem: 'Phu-Luc-Danh-Gia', kind: 'doc' });
    expect(slug('D12. EXTRA_NOTES')).toBe('D12-Extra-Notes');
  });
  it('filters by code, short code or stem', () => {
    const all = ['D01. SLIDES.md', 'D02. BRD.md', 'BUSINESS_CASE.md'].map(sourceOf);
    expect(filterSources(all, ['d2', 'bc']).map((s) => s.code)).toEqual(['D02', 'BUSINESS_CASE']);
    expect(filterSources(all, [])).toHaveLength(3);
  });
});

describe('final/', () => {
  it('matches a hand-finished file to the standard export name', () => {
    expect(finalTarget('D01 Project Overview.pptx')).toEqual({ code: 'D01', out: 'D01-Project-Overview.pptx' });
    expect(finalTarget('d02 brd v3.docx')).toEqual({ code: 'D02', out: 'D02-BRD.docx' });
    expect(finalTarget('D2.pdf')).toEqual({ code: 'D02', out: 'D02-BRD.pdf' });
    expect(finalTarget('BUSINESS_CASE final.xlsx')).toEqual({ code: 'BUSINESS_CASE', out: 'Business-Case.xlsx' });
    expect(finalTarget('README.md')).toBeNull();
    expect(finalTarget('notes.docx')).toBeNull();
    expect(codeOf('D100.md')).toBeNull();
  });
});
