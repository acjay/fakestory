import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { fixture } from '../src/fixture.ts';
import type { Block, RichText } from '../src/model.ts';
import { Reader } from '../src/Reader.tsx';
import { buildStoryLinks } from '../src/storyLinks.tsx';

const text = (plain_text: string, href?: string): RichText => ({ type: 'text', plain_text, href: href ?? null });
const heading = (id: string, title: string): Block => ({
  id,
  type: 'heading_1',
  heading_1: { rich_text: [text(title)] },
});
const paragraph = (id: string, ...runs: RichText[]): Block => ({
  id,
  type: 'paragraph',
  paragraph: { rich_text: runs },
});

const PART_1 = '1855fa8f-f6f5-802b-8630-feaa58ff3459';
const TABLE = 'c7e3d93f-5312-4037-8936-140ee20e6901';

const blocks: Block[] = [
  heading(PART_1, 'Part 1: Tones'),
  heading('22222222-2222-2222-2222-222222222222', 'Part 1: Tones'),
  { id: TABLE, type: 'table', table: {}, children: [] },
  paragraph('p', text('the interval chart', '/965fc5b8e2dc4c979ee582f68d17c408#c7e3d93f531240378936140ee20e6901')),
];

describe('links within the story', () => {
  const links = buildStoryLinks(blocks);

  it('give headings readable, unique anchors', () => {
    expect(links.anchorFor(PART_1)).toBe('part-1-tones');
    expect(links.anchorFor('22222222-2222-2222-2222-222222222222')).toBe('part-1-tones-2');
  });

  it('resolve a heading linked by name, and blocks linked by ID', () => {
    expect(links.resolve('Part%201:%20Tones')).toBe('#part-1-tones');
    expect(links.resolve('/p/1855fa8ff6f5802b8630feaa58ff3459')).toBe('#part-1-tones');
    expect(links.resolve('/965fc5b8e2dc4c979ee582f68d17c408#c7e3d93f531240378936140ee20e6901')).toBe(
      '#block-c7e3d93f531240378936140ee20e6901',
    );
    expect(
      links.resolve('https://www.notion.so/Story-965fc5b8e2dc4c979ee582f68d17c408#1855fa8ff6f5802b8630feaa58ff3459'),
    ).toBe('#part-1-tones');
  });

  it('give other blocks an anchor only when something links to them', () => {
    expect(links.anchorFor(TABLE)).toBe('block-c7e3d93f531240378936140ee20e6901');
    expect(links.anchorFor('p')).toBeUndefined();
  });

  it('leave links to anything outside the story unresolved', () => {
    expect(links.resolve('/p/3be5fa8ff6f5804a858cf4b26331ccbe')).toBeUndefined();
    expect(links.resolve('Part 9: Nowhere')).toBeUndefined();
    expect(links.resolve(undefined)).toBeUndefined();
  });
});

describe('the story with internal links', () => {
  const render = (storyBlocks: Block[]) =>
    renderToStaticMarkup(createElement(Reader, { story: { ...fixture, blocks: storyBlocks } }));

  it('links to headings and blocks in the page', () => {
    const html = render([...blocks, paragraph('q', text('Skip to Part 1', 'Part%201:%20Tones'))]);

    expect(html).toContain('<h2 id="part-1-tones">Part 1: Tones</h2>');
    expect(html).toContain('<a href="#part-1-tones">Skip to Part 1</a>');
    expect(html).toContain('<div id="block-c7e3d93f531240378936140ee20e6901" class="block-anchor">');
    expect(html).toContain('<a href="#block-c7e3d93f531240378936140ee20e6901">the interval chart</a>');
  });

  it('draws Notion’s own callout icons', () => {
    const callout: Block = {
      id: 'c',
      type: 'callout',
      callout: {
        rich_text: [text('Continue reading')],
        icon: { type: 'icon', icon: { name: 'branch', color: 'gray' } },
      },
    };

    expect(render([callout])).toMatch(
      /<span class="callout-icon" aria-hidden="true"><svg viewBox="0 0 24 24"[^>]*><path d="M16 3h5v5/,
    );
  });
});
