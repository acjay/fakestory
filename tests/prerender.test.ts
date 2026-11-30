import { describe, expect, it } from 'vitest';

import { renderPages } from '../src/prerender.tsx';

describe('prerendered pages', () => {
  const pages = renderPages();

  it('give each page its own address, starting at the root', () => {
    expect(pages[0].path).toBe('/');
    expect(new Set(pages.map((page) => page.path)).size).toBe(pages.length);
    expect(pages.every((page) => /^\/([^/?#]+\/)?$/.test(page.path))).toBe(true);
  });

  it('draw each page, with its title', () => {
    for (const page of pages.slice(1)) {
      expect(page.html).toContain('class="reading section-page"');
      expect(page.title).toMatch(/ · /);
    }
  });
});
