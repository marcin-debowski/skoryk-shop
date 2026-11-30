import { MarkdownPipe } from './markdown.pipe';

describe('MarkdownPipe', () => {
  const pipe = new MarkdownPipe();

  it('turns Markdown into HTML', () => {
    const html = pipe.transform('## Opis\n\n**Mocny** kubek\n\n- jeden\n- dwa');

    expect(html).toContain('<h2>Opis</h2>');
    expect(html).toContain('<strong>Mocny</strong>');
    expect(html).toContain('<li>jeden</li>');
  });

  it('returns an empty string for an empty value', () => {
    expect(pipe.transform(null)).toBe('');
  });
});
