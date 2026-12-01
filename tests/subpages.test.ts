import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { renderStoryMarkdown } from '../scripts/markdown.ts';
import type { Block, Story } from '../src/model.ts';
import { Reader } from '../src/Reader.tsx';
import { SectionReader } from '../src/SectionReader.tsx';
import { withSubpages } from '../src/subpages.ts';

const text = (plain_text: string) => [{ type: 'text' as const, plain_text }];
const paragraph = (id: string, words: string): Block => ({
  id,
  type: 'paragraph',
  paragraph: { rich_text: text(words) },
});
const heading = (id: string, type: string, words: string): Block => ({ id, type, [type]: { rich_text: text(words) } });
const subpage = (id: string, title: string, children: Block[]): Block => ({
  id,
  type: 'child_page',
  has_children: true,
  child_page: { title },
  children,
});

const notion: Story = {
  title: 'The Story',
  blocks: [
    paragraph('p0', 'Opening words.'),
    heading('h1', 'heading_1', 'Part 1: Tones'),
    paragraph('p1', 'About tones.'),
    subpage('about', 'About the Story', [
      paragraph('a1', 'Who wrote this, and why.'),
      heading('a2', 'heading_2', 'Thanks'),
    ]),
  ],
  glossary: {},
  footnotes: {},
};
const story = withSubpages(notion);

describe('subpages', () => {
  it('are left out of the story, and kept on their own, by their title', () => {
    expect(story.blocks.map((block) => block.id)).toEqual(['p0', 'h1', 'p1']);
    expect(story.subpages).toEqual([
      { id: 'about-the-story', title: 'About the Story', blocks: notion.blocks[3].children },
    ]);
  });

  it('keep clear of the sections’ addresses and the site’s own', () => {
    const clashing = withSubpages({
      ...notion,
      blocks: [heading('h1', 'heading_1', 'Glossary'), subpage('s1', 'Part 1', []), subpage('s2', 'Glossary', [])],
    });
    expect(clashing.subpages?.map((each) => each.id)).toEqual(['part-1', 'glossary-2']);
  });

  it('show on a page of their own, linked from the contents menu after the glossary', () => {
    const html = renderToStaticMarkup(createElement(SectionReader, { story, pageId: 'about-the-story' }));

    expect(html).toContain('<h2>About the Story</h2>');
    expect(html).toContain('Who wrote this, and why.');
    expect(html).not.toContain('About tones.');
    expect(html).not.toContain('rel="next"');
  });

  it('are linked from the contents menu, and not part of the story on one page', () => {
    const html = renderToStaticMarkup(createElement(Reader, { story }));

    expect(html).not.toContain('Who wrote this');
  });

  it('are found by their headings’ addresses too', () => {
    const html = renderToStaticMarkup(createElement(SectionReader, { story, pageId: 'thanks' }));

    expect(html).toContain('<h2>About the Story</h2>');
  });

  it('appear in story.md, under their title', () => {
    expect(renderStoryMarkdown(notion)).toContain('## 📄 About the Story\n\nWho wrote this, and why.');
  });
});
