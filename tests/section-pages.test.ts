import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { Block, Story } from '../src/model.ts';
import { pageHref, pageIdFromPath, pagesByAnchor, sectionPages, START_PAGE } from '../src/sectionPages.ts';
import { SectionReader } from '../src/SectionReader.tsx';
import { buildStoryLinks } from '../src/storyLinks.tsx';
import { storyContents } from '../src/contents.ts';

const heading = (id: string, type: string, text: string): Block => ({
  id,
  type,
  [type]: { rich_text: [{ type: 'text', plain_text: text }] },
});
const paragraph = (id: string, text: string): Block => ({
  id,
  type: 'paragraph',
  paragraph: { rich_text: [{ type: 'text', plain_text: text }] },
});

const blocks = [
  paragraph('p0', 'Opening words'),
  heading('h1', 'heading_1', 'Part 1: Tones'),
  paragraph('p1', 'The part’s introduction'),
  heading('h2', 'heading_2', 'Hertz and cents'),
  paragraph('p2', 'About cents'),
  heading('h3', 'heading_3', 'Too deep for a page'),
  heading('h4', 'heading_2', 'Our first scale'),
];
const story: Story = { title: 'The Story', blocks, glossary: {}, footnotes: {} };
const links = buildStoryLinks(blocks);

describe('section pages', () => {
  it('start a page at each part and section, after an opening page', () => {
    const pages = sectionPages(blocks, links, 'The Story');

    expect(pages.map((page) => [page.id, page.title, page.partTitle, page.blocks.length])).toEqual([
      [START_PAGE, 'The Story', null, 1],
      ['part-1-tones', 'Part 1: Tones', null, 2],
      ['hertz-and-cents', 'Hertz and cents', 'Part 1: Tones', 3],
      ['our-first-scale', 'Our first scale', 'Part 1: Tones', 1],
    ]);
    expect(pagesByAnchor(pages, links).get('too-deep-for-a-page')).toBe('hertz-and-cents');
  });

  it('leave out a divider that closes a page', () => {
    const withDivider = [...blocks.slice(0, 6), { id: 'd', type: 'divider', divider: {} }, ...blocks.slice(6)];
    const pages = sectionPages(withDivider, buildStoryLinks(withDivider), 'The Story');

    expect(pages[2].blocks.map((block) => block.type)).toEqual(['heading_2', 'paragraph', 'heading_3']);
  });

  it('have addresses at the site’s root', () => {
    expect(pageHref(START_PAGE)).toBe('/');
    expect(pageHref('hertz-and-cents')).toBe('/hertz-and-cents/');
    expect(pageHref('hertz-and-cents', 'too-deep-for-a-page')).toBe('/hertz-and-cents/#too-deep-for-a-page');
  });

  it('are named by their address’s path', () => {
    expect(pageIdFromPath('/')).toBeNull();
    expect(pageIdFromPath('/hertz-and-cents/')).toBe('hertz-and-cents');
    expect(pageIdFromPath('/hertz-and-cents')).toBe('hertz-and-cents');
  });

  it('show one page, with links to the ones either side', () => {
    const html = renderToStaticMarkup(createElement(SectionReader, { story, pageId: 'hertz-and-cents' }));

    expect(html).toContain('About cents');
    expect(html).not.toContain('Opening words');
    expect(html).toContain('<span class="story-map-title">Part 1: Tones</span>');
    expect(html).toMatch(/aria-label="Part 1: Tones: you’re on Hertz and cents, 1 of \d+"/);
    expect(html).toContain('href="/part-1-tones/" rel="prev"');
    expect(html).toContain('href="/our-first-scale/" rel="next"');
    expect(html).toContain('aria-label="Next: Our first scale"'); // and in the header
  });

  it('say an unknown one is not found, with a way back', () => {
    const html = renderToStaticMarkup(createElement(SectionReader, { story, pageId: 'gone' }));

    expect(html).toContain('<h2>Page not found</h2>');
    expect(html).toContain('<a href="/">Start reading from the beginning</a>');
    expect(html).not.toContain('Opening words');
    expect(html).not.toContain('rel="next"');
  });
});

describe('a part read as one page', () => {
  const flattened = [
    heading('r', 'heading_1', 'Review'),
    paragraph('rp', 'Some questions.'),
    heading('q1', 'heading_2', 'Why seven?'),
    paragraph('q1p', 'Because.'),
    heading('q2', 'heading_2', 'Why twelve?'),
    paragraph('q2p', 'Also because.'),
    heading('f', 'heading_1', 'Further Reading'),
  ].map((block) => (block.id === 'r' ? { ...block, flatten: true } : block));
  const flatLinks = buildStoryLinks(flattened);

  it('keeps its sections on its own page, as headings', () => {
    const pages = sectionPages(flattened, flatLinks, 'The Story');

    expect(pages.map((page) => [page.id, page.blocks.length])).toEqual([
      ['review', 6],
      ['further-reading', 1],
    ]);
    expect(pagesByAnchor(pages, flatLinks).get('why-twelve')).toBe('review');
  });

  it('lists it in the contents on its own, without its sections', () => {
    expect(storyContents(flattened, flatLinks).map((part) => [part.title, part.sections.length])).toEqual([
      ['Review', 0],
      ['Further Reading', 0],
    ]);
  });

  it('links its sections to their places on its page', () => {
    const html = renderToStaticMarkup(
      createElement(SectionReader, { story: { ...story, blocks: flattened }, pageId: 'review' }),
    );

    expect(html).toContain('<h3 id="why-seven">Why seven?</h3>');
    expect(html).toContain('<h3 id="why-twelve">Why twelve?</h3>');
    expect(html).toContain('href="/further-reading/" rel="next"');
  });
});
