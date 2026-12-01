import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAGES, pageHtml } from './pages';

// tests run from the project root
const indexHtml = readFileSync('index.html', 'utf8');

describe('per-page link previews', () => {
  it("puts a page's title, description and URLs in every preview tag", () => {
    const html = pageHtml(indexHtml, '/about-josh', PAGES['/about-josh']);
    const title = 'About Josh | Josh Codes Things';
    expect(html).toContain(`<title>${title}</title>`);
    expect(html.match(/content="About Josh \| Josh Codes Things"/g)).toHaveLength(2); // og + twitter
    expect(html.match(/Who Joshua Martinez is/g)).toHaveLength(3); // meta, og, twitter
    expect(html.match(/https:\/\/joshcodesthings\.com\/about-josh"/g)).toHaveLength(2); // canonical, og:url
    expect(html).not.toContain('Senior Front End Developer</title>');
  });

  it('escapes quotes and falls back to the site description', () => {
    const html = pageHtml(indexHtml, '/x', { title: 'A "quoted" page' });
    expect(html).toContain('<title>A &quot;quoted&quot; page | Josh Codes Things</title>');
    expect(html).toContain('built as a Mega Man X style game.');
  });

  it('fails loudly if index.html loses a tag', () => {
    expect(() => pageHtml('<html></html>', '/about-josh', PAGES['/about-josh'])).toThrow();
  });
});
