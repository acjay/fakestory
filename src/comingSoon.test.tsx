import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { withComingSoon } from './comingSoon';
import type { Block, RichText, Story } from './model';
import { SectionReader } from './SectionReader';
import { pagesByAnchor, sectionPages } from './sectionPages';
import { buildStoryLinks } from './storyLinks';

const text = (content: string, extra: Partial<RichText> = {}): RichText => ({
  type: 'text',
  plain_text: content,
  ...extra,
});
const block = (id: string, type: string, content = '', extra: Partial<Block> = {}): Block => ({
  id,
  type,
  [type]: { rich_text: content ? [text(content)] : [] },
  ...extra,
});

const story: Story = {
  title: 'The Story',
  glossary: {},
  footnotes: { kept: [text('Kept.')], gone: [text('Gone.')] },
  blocks: [
    block('p1', 'heading_1', 'Part 1: Tones'),
    block('s1', 'heading_2', 'Pitch'),
    block('s1p', 'paragraph', 'Pitch is released.'),
    block('p4', 'heading_1', 'Part 4: Notation', { coming_soon: true }),
    { id: 'p4p', type: 'paragraph', paragraph: { rich_text: [text('The story of names.', { footnote: 'kept' })] } },
    block('s4a', 'heading_2', 'Snap back to reality'),
    { id: 's4ap', type: 'paragraph', paragraph: { rich_text: [text('Unreleased words.', { footnote: 'gone' })] } },
    block('s4b', 'heading_2', 'Staves'),
    block('s4bp', 'paragraph', 'More unreleased words.'),
    block('d', 'divider'),
    block('p5', 'heading_1', 'Part 5: Tonality'),
  ],
};

describe('parts coming soon', () => {
  it('leave their sections out, keeping their headings for the table of contents, after a callout', () => {
    const result = withComingSoon(story, { hide: true });

    expect(result.blocks.map((b) => b.id)).toEqual([
      'p1',
      's1',
      's1p',
      'p4',
      'p4p',
      'p4-coming-soon',
      's4a',
      's4b',
      'p5',
    ]);
    expect(result.blocks.find((b) => b.id === 'p4-coming-soon')?.coming_soon_callout).toEqual({
      sections: ['Snap back to reality', 'Staves'],
      preview: false,
    });
    expect(result.blocks.find((b) => b.id === 's4a')?.unreleased).toBe(true);
    expect(JSON.stringify(result)).not.toContain('Unreleased words');
    expect(Object.keys(result.footnotes)).toEqual(['kept']);
  });

  it('keep everything in previews, with the callout', () => {
    const result = withComingSoon(story, { hide: false });

    expect(result.blocks.map((b) => b.id)).toEqual([
      'p1',
      's1',
      's1p',
      'p4',
      'p4p',
      'p4-coming-soon',
      's4a',
      's4ap',
      's4b',
      's4bp',
      'd',
      'p5',
    ]);
    expect(result.blocks.find((b) => b.id === 'p4-coming-soon')?.coming_soon_callout).toMatchObject({ preview: true });
  });

  it('leave stories without them alone', () => {
    const plain = { ...story, blocks: story.blocks.map(({ coming_soon: _, ...rest }) => rest as Block) };

    expect(withComingSoon(plain, { hide: true })).toBe(plain);
  });

  it('send their sections’ addresses to the part’s page, which shows the callout', () => {
    const hidden = withComingSoon(story, { hide: true });
    const links = buildStoryLinks(hidden.blocks);
    const pages = sectionPages(hidden.blocks, links, hidden.title);

    expect(pages.map((page) => page.id)).toEqual(['part-1-tones', 'pitch', 'part-4-notation', 'part-5-tonality']);
    expect(pagesByAnchor(pages, links).get('staves')).toBe('part-4-notation');

    const html = renderToStaticMarkup(<SectionReader story={hidden} pageId="staves" />);
    expect(html).toContain('Coming soon');
    expect(html).toContain('Snap back to reality • Staves');
    expect(html).toContain('The story of names.');
    expect(html).not.toContain('<h3');
  });
});
