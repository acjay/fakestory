import { describe, expect, it } from 'vitest';

import { currentStory } from '../src/loadStory.ts';
import type { Block } from '../src/model.ts';
import { NOT_FOUND_PATH, previewTitle, renderPages, sitemap } from '../src/prerender.tsx';
import { isUnreleasedPart } from '../src/unreleased.ts';

const plainText = (block: Block) =>
  ((block[block.type] as { rich_text?: { plain_text: string }[] })?.rich_text ?? [])
    .map((run) => run.plain_text)
    .join('');

describe('prerendered pages', () => {
  const pages = renderPages();
  const sections = pages.filter((page) => !['/glossary/', '/contents/', NOT_FOUND_PATH].includes(page.path));

  it('give each page its own address, starting at the root', () => {
    expect(pages[0].path).toBe('/');
    expect(new Set(pages.map((page) => page.path)).size).toBe(pages.length);
    expect(sections.every((page) => /^\/(?:[^/?#]+\/)?$/.test(page.path))).toBe(true);
  });

  it('draw each page, with its title', () => {
    for (const page of sections.slice(1)) {
      expect(page.html).toContain('class="reading section-page"');
      expect(page.title).toMatch(/ · /);
      // Each names its own address, except an unreleased section's, which
      // shows its part's page, and names that page's address.
      const url = page.head.match(/<meta property="og:url" content="(?<url>[^"]+)"/)?.groups?.url;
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

  it('include a not-found page, kept out of searches', () => {
    const notFound = pages.find((page) => page.path === NOT_FOUND_PATH);

    expect(notFound?.html).toContain('<h2>Page not found</h2>');
    expect(notFound?.head).toContain('noindex');
  });

  it('list each page once in the sitemap, by its own address', () => {
    const xml = sitemap(pages);
    const urls = [...xml.matchAll(/<loc>(?<url>[^<]+)<\/loc>/g)].map((match) => match.groups!.url);

    expect(urls[0]).toBe('https://fakestory.music/');
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).not.toContain(`https://fakestory.music${NOT_FOUND_PATH}`);
    expect(urls).toEqual(pages.filter((page) => !page.unlisted).map((page) => `https://fakestory.music${page.path}`));
  });

  it('include the full table of contents, without unreleased parts’ sections', () => {
    const contents = pages.find((page) => page.path === '/contents/');

    expect(contents?.html).toContain('<h2>Table of contents</h2>');
    expect(contents?.html).toContain('<p class="contents-outline-summary">');
    // An unreleased part, and the first section in it, found in the story so the
    // check doesn't break when parts are renamed or renumbered.
    const blocks = currentStory().blocks;
    const partIndex = blocks.findIndex(isUnreleasedPart);
    if (partIndex < 0) {
      return;
    }
    const part = plainText(blocks[partIndex]);
    const section = blocks.slice(partIndex + 1).find((block) => block.type === 'heading_2');

    expect(contents?.html).toContain(`${part}</a><span class="contents-outline-tag">Coming soon</span>`);
    if (section) {
      expect(contents?.html).not.toContain(`>${plainText(section)}<`);
    }
  });
});
