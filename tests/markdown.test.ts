import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { renderStoryMarkdown } from '../scripts/markdown.ts';
import { storyFrom } from '../src/annotations.ts';
import type { Block, RichText, Story, StoredStory } from '../src/model.ts';

const text = (content: string, extra: Partial<RichText> = {}): RichText => ({
  type: 'text',
  plain_text: content,
  href: null,
  ...extra,
});

const block = (type: string, data: Record<string, unknown> = {}, children?: Block[]): Block => ({
  id: `${type}-${Math.random()}`,
  type,
  [type]: data,
  ...(children ? { children } : {}),
});

const paragraph = (...runs: RichText[]) => block('paragraph', { rich_text: runs });

const story = (blocks: Block[], footnotes: Story['footnotes'] = {}): Story => ({
  title: 'Title',
  blocks,
  glossary: {},
  footnotes,
});

/** The rendered body, without the generated-file comment and the title. */
const body = (blocks: Block[], footnotes?: Story['footnotes']) =>
  renderStoryMarkdown(story(blocks, footnotes)).split('\n\n').slice(2).join('\n\n').trimEnd();

describe('story Markdown', () => {
  it('starts with a generated-file note and the title', () => {
    const markdown = renderStoryMarkdown(story([paragraph(text('Hi'))]));

    expect(markdown).toMatch(/^<!-- Generated from Notion .* -->\n\n# Title\n\nHi\n$/);
  });

  it('shifts headings below the title', () => {
    const blocks = [1, 2, 3].map((level) => block(`heading_${level}`, { rich_text: [text(`H${level}`)] }));

    expect(body(blocks)).toBe('## H1\n\n### H2\n\n#### H3');
  });

  it('formats runs, keeping spaces outside the markers', () => {
    const runs = [
      text('Plain, '),
      text('bold ', { annotations: { bold: true } }),
      text('and italic', { annotations: { italic: true } }),
      text(' and '),
      text('code', { annotations: { code: true } }),
    ];

    expect(body([paragraph(...runs)])).toBe('Plain, **bold** *and italic* and `code`');
  });

  it('merges neighbouring runs with the same formatting', () => {
    const bold = { annotations: { bold: true } };

    expect(body([paragraph(text('one', bold), text(' two', bold))])).toBe('**one two**');
  });

  it('escapes Markdown in the text', () => {
    expect(body([paragraph(text('2 * 3 costs $5 <today> [maybe]'))])).toBe(
      '2 \\* 3 costs \\$5 \\<today\\> \\[maybe\\]',
    );
    expect(body([paragraph(text('# not a heading'))])).toBe('\\# not a heading');
    expect(body([paragraph(text('1. not a list'))])).toBe('1\\. not a list');
  });

  it('writes links and math', () => {
    const runs = [
      text('a link', { href: 'https://example.com/' }),
      text(' and '),
      { type: 'equation', plain_text: 'x', equation: { expression: '\\alpha_1' } } as RichText,
    ];

    expect(body([paragraph(...runs)])).toBe('[a link](https://example.com/) and $\\alpha_1$');
    expect(body([block('equation', { expression: 'E = mc^2' })])).toBe('$$\nE = mc^2\n$$');
  });

  it('wraps dynamic numbers in a tag with their expression', () => {
    const runs = [
      text('at '),
      text('400', { dynamic: 'base tone + octave' }),
      text('Hz', { dynamic: 'base tone + octave' }),
    ];

    expect(body([paragraph(...runs)])).toBe('at <dynamic-content expr="base tone + octave">400Hz</dynamic-content>');
  });

  it('labels footnotes by the end of their ID, defining each after the block that first cites it', () => {
    const noteA = '1185fa8f-f6f5-804c-8587-001ca2de46a9';
    const noteB = '1185fa8f-f6f5-809a-a194-001c2f698be2';
    const blocks = [
      paragraph(text('First', { footnote: noteB }), text(' then '), text('second', { footnote: noteA })),
      paragraph(text('No notes')),
      paragraph(text('First again', { footnote: noteB })),
    ];
    const footnotes = { [noteA]: [text('Note A')], [noteB]: [text('Note B')] };

    expect(body(blocks, footnotes)).toBe(
      'First[^2f698be2] then second[^a2de46a9]\n\n[^2f698be2]: Note B\n[^a2de46a9]: Note A\n\n' +
        'No notes\n\nFirst again[^2f698be2]',
    );
  });

  it('lengthens footnote labels that would clash', () => {
    const blocks = [paragraph(text('One', { footnote: 'aaaa-12345678' }), text('Two', { footnote: 'bbbb-12345678' }))];
    const footnotes = { 'aaaa-12345678': [text('A')], 'bbbb-12345678': [text('B')] };

    expect(body(blocks, footnotes)).toBe('One[^a12345678]Two[^b12345678]\n\n[^a12345678]: A\n[^b12345678]: B');
  });

  it('keeps footnote definitions out of lists', () => {
    const item = (content: string, footnote?: string) =>
      block('bulleted_list_item', { rich_text: [text(content, { footnote })] });
    const blocks = [item('One', 'note-00000001'), item('Two')];

    expect(body(blocks, { 'note-00000001': [text('A')] })).toBe('- One[^00000001]\n- Two\n\n[^00000001]: A');
  });

  it('keeps lists tight and nests children under their item', () => {
    const blocks = [
      block('bulleted_list_item', { rich_text: [text('One')] }, [
        block('bulleted_list_item', { rich_text: [text('Inner')] }),
      ]),
      block('bulleted_list_item', { rich_text: [text('Two')] }),
      block('numbered_list_item', { rich_text: [text('First')] }),
      block('numbered_list_item', { rich_text: [text('Second')] }),
    ];

    expect(body(blocks)).toBe('- One\n\n  - Inner\n- Two\n\n1. First\n2. Second');
  });

  it('quotes callouts, with their emoji', () => {
    const callout = block('callout', { rich_text: [text('Note this')], icon: { type: 'emoji', emoji: '💡' } }, [
      paragraph(text('More')),
    ]);

    expect(body([callout])).toBe('> 💡 Note this\n>\n> More');
  });

  it('writes tables, with an empty header row when Notion has none', () => {
    const row = (...cells: string[]) => block('table_row', { cells: cells.map((cell) => [text(cell)]) });
    const table = block('table', { table_width: 2, has_column_header: false }, [row('a', 'b'), row('c', 'd|e')]);

    expect(body([table])).toBe('|   |   |\n| --- | --- |\n| a | b |\n| c | d\\|e |');
  });

  it('shows images by their local path, with the caption below', () => {
    const image = block('image', { type: 'local', path: 'images/x.png', caption: [text('A [keyboard]')] });

    expect(body([image])).toBe('![A \\[keyboard\\]](images/x.png)\n\n*A \\[keyboard\\]*');
  });

  it('names demo embeds and spells out their settings', () => {
    const url = 'https://fakestory.alanjay1.workers.dev/demos/note-buttons/?buttons=%CE%B11&title=Our%20base%20tone';

    expect(body([block('embed', { url })])).toBe(`**Demo:** [Our base tone](${url}) (note-buttons: \`buttons=α1\`)`);
    expect(body([block('embed', { url: 'https://codepen.io/x' })])).toBe('Embed: <https://codepen.io/x>');
  });
});

describe('story Markdown glossary', () => {
  it('lists the terms at the end, alphabetically', () => {
    const glossary = {
      octave: { name: 'octave', definition: [text('A 2:1 ratio.')] },
      fifth: { name: 'fifth', synonyms: ['P5'], definition: [text('A 3:2 ratio.')] },
    };
    const markdown = renderStoryMarkdown({ ...story([paragraph(text('Hi'))]), glossary });

    expect(markdown).toMatch(
      /Hi\n\n## Glossary\n\n\*\*fifth\*\* \(also: P5\): A 3:2 ratio\.\n\n\*\*octave\*\*: A 2:1 ratio\.\n$/,
    );
  });
});

describe('content/story.md', () => {
  const content = join(import.meta.dirname, '..', 'content');

  it.runIf(existsSync(join(content, 'story.json')))('matches content/story.json', () => {
    const snapshot = storyFrom(JSON.parse(readFileSync(join(content, 'story.json'), 'utf8')) as StoredStory);
    const markdown = readFileSync(join(content, 'story.md'), 'utf8');

    // If this fails, re-run the import, or render story.md from story.json
    // with: npm run render:markdown
    expect(markdown).toBe(renderStoryMarkdown(snapshot));
  });
});
