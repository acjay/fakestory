import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { revealsUnreleased, withComingSoon } from './comingSoon';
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
  it('hide their sections, keeping their headings for the table of contents, after a callout', () => {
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
      kind: 'part',
      sections: ['Snap back to reality', 'Staves'],
      revealed: false,
    });
    expect(result.blocks.find((b) => b.id === 's4a')?.unreleased).toBe(true);
    expect(JSON.stringify(result)).not.toContain('Unreleased words');
    expect(Object.keys(result.footnotes)).toEqual(['kept']);
  });

  it('keep everything when shown, with the callout', () => {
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
    expect(result.blocks.find((b) => b.id === 'p4-coming-soon')?.coming_soon_callout).toMatchObject({ revealed: true });
  });

  it('leave stories without them alone', () => {
    const plain = { ...story, blocks: story.blocks.map(({ coming_soon: _, ...rest }) => rest as Block) };

    expect(withComingSoon(plain, { hide: true })).toBe(plain);
  });

  it('apply once', () => {
    const once = withComingSoon(story, { hide: true });

    expect(withComingSoon(once, { hide: true })).toBe(once);
  });

  it('send their sections’ addresses to the part’s page, which shows the callout', () => {
    const hidden = withComingSoon(story, { hide: true });
    const links = buildStoryLinks(hidden.blocks);
    const pages = sectionPages(hidden.blocks, links, hidden.title);

    expect(pages.map((page) => page.id)).toEqual(['part-1-tones', 'pitch', 'part-4-notation', 'part-5-tonality']);
    expect(pagesByAnchor(pages, links).get('staves')).toBe('part-4-notation');

    const html = renderToStaticMarkup(<SectionReader story={story} pageId="staves" />);
    expect(html).toContain('Coming soon');
    expect(html).toContain('Snap back to reality • Staves');
    expect(html).toContain('The story of names.');
    expect(html).not.toContain('<h3');
  });

  it('show their sections from ?unreleased, for the rest of the tab, until ?unreleased=0', () => {
    const storage = new Map<string, string>();
    const session = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
      removeItem: (key: string) => void storage.delete(key),
    };

    expect(revealsUnreleased('', session)).toBe(false);
    expect(revealsUnreleased('?unreleased', session)).toBe(true);
    expect(revealsUnreleased('', session)).toBe(true); // remembered
    expect(revealsUnreleased('?unreleased=0', session)).toBe(false);
    expect(revealsUnreleased('', session)).toBe(false);
    expect(revealsUnreleased('?unreleased=1', null)).toBe(true); // no storage: the address alone
  });

  it('are hidden in the pages drawn ahead of time, whoever asks', () => {
    const html = renderToStaticMarkup(<SectionReader story={story} pageId="part-4-notation" />);

    expect(html).toContain('Snap back to reality • Staves');
    expect(html).not.toContain('Unreleased words');
  });

  it('can be single sections, in a released part: their page keeps its heading and a callout', () => {
    const withSection: Story = {
      ...story,
      blocks: [
        block('p1', 'heading_1', 'Part 1: Tones'),
        block('s1', 'heading_2', 'Pitch', { coming_soon: true }),
        block('s1p', 'paragraph', 'Pitch is unreleased.'),
        block('s2', 'heading_2', 'Timbre'),
        block('s2p', 'paragraph', 'Timbre is released.'),
      ],
    };
    const hidden = withComingSoon(withSection, { hide: true });

    expect(hidden.blocks.map((b) => b.id)).toEqual(['p1', 's1', 's1-coming-soon', 's2', 's2p']);
    expect(hidden.blocks[2].coming_soon_callout).toEqual({ kind: 'section', sections: [], revealed: false });
    expect(withComingSoon(withSection, { hide: false }).blocks.map((b) => b.id)).toEqual([
      'p1',
      's1',
      's1-coming-soon',
      's1p',
      's2',
      's2p',
    ]);

    const html = renderToStaticMarkup(<SectionReader story={withSection} pageId="pitch" />);
    expect(html).toContain('This section is under revision');
    expect(html).toContain('<h3 id="pitch">');
    expect(html).not.toContain('Pitch is unreleased.');
  });
});
