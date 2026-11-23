import { slugify } from './slugify';

describe('slugify', () => {
  it('replaces Polish letters and spaces', () => {
    expect(slugify('Kubki i filiżanki')).toBe('kubki-i-filizanki');
    expect(slugify('Żółć ŁĄKA')).toBe('zolc-laka');
  });

  it('removes other characters and extra dashes', () => {
    expect(slugify('  Dom & kuchnia!  ')).toBe('dom-kuchnia');
    expect(slugify('Prezenty -- 2026')).toBe('prezenty-2026');
  });

  it('respects the maximum length', () => {
    expect(slugify('abc def', 4)).toBe('abc');
  });
});
