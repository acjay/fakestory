import { describe, expect, it } from 'vitest';

import { currentStory } from '../src/loadStory.ts';
import { previewTitle, renderPages } from '../src/prerender.tsx';

describe('prerendered pages', () => {
  const pages = renderPages();
  const sections = pages.filter((page) => page.path !== '/glossary/');

  it('give each page its own address, starting at the root', () => {
    expect(pages[0].path).toBe('/');
    expect(new Set(pages.map((page) => page.path)).size).toBe(pages.length);
    expect(pages.every((page) => /^\/([^/?#]+\/)?$/.test(page.path))).toBe(true);
  });

  it('draw each page, with its title', () => {
    for (const page of sections.slice(1)) {
      expect(page.html).toContain('class="reading section-page"');
      expect(page.title).toMatch(/ · /);
      // Each names its own address, except an unreleased section's, which
      // shows its part's page, and names that page's address.
      const url = page.head.match(/<meta property="og:url" content="([^"]+)"/)?.[1];
      const named = pages.find((other) => `https://fakestory.music${other.path}` === url);
      expect(named?.head).toContain(`<meta property="og:url" content="${url}" />`);
      expect(named === page || named?.html === page.html).toBe(true);
    }
  });

  it('include the glossary, once there is one', () => {
    const glossary = pages.find((page) => page.path === '/glossary/');
    const hasGlossary = Object.keys(currentStory().glossary).length > 0;

    expect(Boolean(glossary)).toBe(hasGlossary);
    if (glossary) {
      expect(glossary.html).toContain('<h1 class="glossary-page-title">Glossary</h1>');
      expect(glossary.title).toBe(`Glossary · ${currentStory().title}`);
    }
  });

  it('title previews by section and part, or a part by its name', () => {
    const page = { id: 'x', blocks: [] };

    expect(previewTitle({ ...page, title: 'Where we’re going', partTitle: 'Intro' })).toBe('Where we’re going · Intro');
    expect(previewTitle({ ...page, title: 'Part 1: Tones', partTitle: null })).toBe('Part 1: Tones');
  });
});
