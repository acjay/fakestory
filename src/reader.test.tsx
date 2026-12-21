import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { fixture } from './fixture';
import { storyContents } from './contents';
import { ContentsPanel } from './ContentsMenu';
import { ControlsPanel } from './ControlsMenu';
import { safeHref } from './links';
import type { Block, RichText, Story } from './model';
import { NoteButtonsDemo } from './demos/noteButtons/NoteButtonsDemo';
import { Reader } from './Reader';
import { buildStoryLinks } from './storyLinks';

// No images are committed for tests: pretend one exists.
vi.mock('./storyImages', () => ({
  storyImageUrl: (path: string) => (path === 'images/test.png' ? '/assets/test-abc123.png' : undefined),
}));

const text = (plain_text: string, footnote?: string): RichText => ({ type: 'text', plain_text, footnote });

/** Render a story with a single paragraph. */
const renderParagraph = (rich_text: RichText[], footnotes: Story['footnotes'] = {}) =>
  renderToStaticMarkup(
    <Reader story={{ ...fixture, footnotes, blocks: [{ id: 'p', type: 'paragraph', paragraph: { rich_text } }] }} />,
  );

describe('Reader', () => {
  it('renders columns, equations, references and demo placeholder', () => {
    const html = renderToStaticMarkup(<Reader story={fixture} />);

    expect(html).toContain('class="columns"');
    expect(html).toContain('katex');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('Not yet implemented');
  });

  it('renders an explicit unsupported-block notice rather than dropping content', () => {
    const story = { ...fixture, blocks: [{ id: 'x', type: 'video', video: {} }] };

    expect(renderToStaticMarkup(<Reader story={story} />)).toContain('Unsupported block: video');
  });
});

describe('lists', () => {
  const item = (id: string, type: string, label: string, children?: Block[]): Block => ({
    id,
    type,
    [type]: { rich_text: [text(label)] },
    ...(children ? { has_children: true, children } : {}),
  });
  const render = (blocks: Block[]) => renderToStaticMarkup(<Reader story={{ ...fixture, blocks }} />);

  it('groups consecutive items into one list, nesting children', () => {
    const html = render([
      item('a', 'bulleted_list_item', 'One', [item('a1', 'bulleted_list_item', 'One and a half')]),
      item('b', 'bulleted_list_item', 'Two'),
    ]);

    expect(html).toContain('<ul><li>One<ul><li>One and a half</li></ul></li><li>Two</li></ul>');
  });

  it('starts a new list when the type changes or another block interrupts', () => {
    const html = render([
      item('a', 'numbered_list_item', 'One'),
      item('b', 'numbered_list_item', 'Two'),
      item('c', 'bulleted_list_item', 'Dot'),
      item('p', 'paragraph', 'Break'),
      item('d', 'bulleted_list_item', 'Dot again'),
    ]);

    expect(html).toContain(
      '<ol><li>One</li><li>Two</li></ol><ul><li>Dot</li></ul><p>Break</p><ul><li>Dot again</li></ul>',
    );
  });
});

describe('numbered lists from Notion', () => {
  const numbered = (id: string, label: string, extra: Record<string, unknown> = {}): Block => ({
    id,
    type: 'numbered_list_item',
    numbered_list_item: { rich_text: [text(label)], ...extra },
  });
  const render = (blocks: Block[]) => renderToStaticMarkup(<Reader story={{ ...fixture, blocks }} />);

  it('keeps the number a list starts at, as in a second column carrying on from 13', () => {
    const html = render([numbered('n', 'Nu', { list_start_index: 13 }), numbered('x', 'Xi')]);
    expect(html).toContain('<ol start="13"><li>Nu</li><li>Xi</li></ol>');
  });

  it('keeps an item with its own number in the list, rather than starting a new one with a gap', () => {
    // As left by moving items between columns in Notion: Iota keeps the 9 it would get anyway.
    const html = render([
      numbered('e', 'Eta', { list_start_index: 7 }),
      numbered('t', 'Theta'),
      numbered('i', 'Iota', { list_start_index: 9 }),
      numbered('k', 'Kappa'),
    ]);
    expect(html).toContain('<ol start="7"><li>Eta</li><li>Theta</li><li value="9">Iota</li><li>Kappa</li></ol>');
  });

  it('shows the number Notion gives an item mid-list, and carries on from it', () => {
    const html = render([
      numbered('a', 'One'),
      numbered('b', 'Ten', { list_start_index: 10 }),
      numbered('c', 'Eleven'),
    ]);
    expect(html).toContain('<ol><li>One</li><li value="10">Ten</li><li>Eleven</li></ol>');
  });

  it('numbers with letters or roman numerals when Notion does', () => {
    expect(render([numbered('a', 'One', { list_format: 'letters' })])).toContain('<ol type="a">');
    expect(render([numbered('a', 'One', { list_format: 'roman' })])).toContain('<ol type="i">');
  });
});

describe('tables, callouts and synced blocks', () => {
  const render = (blocks: Block[]) => renderToStaticMarkup(<Reader story={{ ...fixture, blocks }} />);
  const row = (id: string, ...cells: string[]): Block => ({
    id,
    type: 'table_row',
    table_row: { cells: cells.map((cell) => [text(cell)]) },
  });

  it('renders a table with column and row headers', () => {
    const html = render([
      {
        id: 't',
        type: 'table',
        table: { has_column_header: true, has_row_header: true },
        children: [row('h', 'Name', 'Ratio'), row('r', 'Fifth', '3:2')],
      },
    ]);

    expect(html).toContain(
      '<thead><tr><th scope="col">Name</th><th scope="col">Ratio</th></tr></thead>' +
        '<tbody><tr><th scope="row">Fifth</th><td>3:2</td></tr></tbody>',
    );
  });

  it('renders a table without headers as plain cells', () => {
    const html = render([{ id: 't', type: 'table', table: {}, children: [row('r', 'One', 'Two')] }]);

    expect(html).toContain('<table><tbody><tr><td>One</td><td>Two</td></tr></tbody></table>');
  });

  it('renders a callout with its emoji and color', () => {
    const html = render([
      {
        id: 'c',
        type: 'callout',
        callout: { rich_text: [text('Heads up')], icon: { type: 'emoji', emoji: '💡' }, color: 'blue_background' },
      },
    ]);

    expect(html).toContain(
      '<aside class="callout" data-color="blue_background"><span class="callout-icon" aria-hidden="true">💡</span>' +
        '<div class="callout-body"><p>Heads up</p></div></aside>',
    );
  });

  it('renders a synced block as its content, or a notice if it has none', () => {
    const paragraph: Block = { id: 'p', type: 'paragraph', paragraph: { rich_text: [text('Shared')] } };

    expect(render([{ id: 's', type: 'synced_block', synced_block: {}, children: [paragraph] }])).toContain(
      '<div class="reading"><p>Shared</p></div>',
    );
    expect(render([{ id: 's', type: 'synced_block', synced_block: {} }])).toContain('Synced block with no content');
  });
});

describe('footnotes', () => {
  it('renders the anchor and its marker button as one unit', () => {
    const html = renderParagraph([text('Before '), text('anchored', 'n1'), text(' after.')], {
      n1: [text('The note.')],
    });

    expect(html).toContain(
      '<span class="footnote">anchored<span class="inline-detail">' +
        '<button type="button" class="footnote-marker" aria-label="Footnote" aria-expanded="false">' +
        '<span aria-hidden="true">♪</span></button></span></span>',
    );
    // Closed by default: the note isn't rendered until opened.
    expect(html).not.toContain('The note.');
  });

  it('wraps an anchor that spans several runs once, with one marker', () => {
    const bold: RichText = { ...text('bold', 'n1'), annotations: { bold: true } };
    const html = renderParagraph([text('plain ', 'n1'), bold], { n1: [text('Note.')] });

    expect(html).toContain('<span class="footnote">plain <strong>bold</strong><span class="inline-detail">');
    expect(html.match(/footnote-marker/g)).toHaveLength(1);
  });

  it('renders anchored text without a marker if the note is missing', () => {
    const html = renderParagraph([text('orphan', 'missing')]);

    expect(html).toContain('<p>orphan</p>');
  });
});

describe('links', () => {
  it('rejects unsafe ones', () => {
    expect(safeHref('javascript:alert(1)')).toBeUndefined();
  });
});

describe('images', () => {
  const render = (image: Record<string, unknown>) =>
    renderToStaticMarkup(<Reader story={{ ...fixture, blocks: [{ id: 'i', type: 'image', image }] }} />);

  it('render a local image as a figure, with its caption as the text alternative', () => {
    const html = render({ type: 'local', path: 'images/test.png', caption: [text('A '), text('keyboard')] });

    expect(html).toMatch(/<figure class="story-image"><img src="[^"]+" alt="A keyboard"/);
    expect(html).toContain('<figcaption>A keyboard</figcaption>');
  });

  it('show a notice for an image that isn’t available locally, rather than loading it from Notion', () => {
    const html = render({ type: 'external', external: { url: 'https://example.com/a.png' }, caption: [] });

    expect(html).toContain('Image not available');
    expect(html).not.toContain('example.com');
  });
});

describe('header', () => {
  it('has a main menu, closed to begin with, and a Support link in the corner', () => {
    const html = renderToStaticMarkup(<Reader story={fixture} />);

    expect(html).toMatch(
      /<button type="button" class="header-menu-button" aria-label="Menu"[^>]*aria-expanded="false"/,
    );
    expect(html).not.toContain('aria-label="Links"');
    expect(html).toContain(
      '<a href="https://ko-fi.com/acjay" class="support-button" target="_blank" rel="noopener" aria-label="Support">',
    );
  });

  it('has a controls menu: sound on or off, and the tone settings a step further in', () => {
    const html = renderToStaticMarkup(<Reader story={fixture} />);
    const overview = renderToStaticMarkup(<ControlsPanel />);
    const tone = renderToStaticMarkup(<ControlsPanel initialView="tone" />);

    expect(html).toMatch(/<button type="button" class="header-menu-button" aria-label="Controls"/);
    expect(overview).toMatch(/aria-labelledby="controls-sound-label"><button type="button" aria-pressed="true">On</);
    expect(overview).toContain('<button type="button" aria-pressed="false">Off</button>');
    expect(overview).toContain('aria-label="Tone: 200 Hz, Odd only · 1/n, 16 harmonics"');
    expect(overview).not.toContain('aria-label="Harmonic profile"'); // a step further in
    expect(tone).toContain('aria-label="Harmonic profile"');
    expect(tone).toContain('Controls</button>'); // the way back
  });

  it('leaves out the demos’ own ♪ button in the story, but not on their own pages', () => {
    const embed = (url: string): Block => ({ id: 'e', type: 'embed', embed: { url } });
    const story = { ...fixture, blocks: [embed('https://fakestory.alanjay1.workers.dev/demos/note-buttons/')] };

    expect(renderToStaticMarkup(<Reader story={story} />)).not.toContain('tone-settings-button');
    expect(renderToStaticMarkup(<NoteButtonsDemo params={new URLSearchParams('')} title="Alone" />)).toContain(
      'tone-settings-button',
    );
  });

  it('has a table of contents: the parts, then a part’s sections', () => {
    const heading = (id: string, type: string, text: string): Block => ({
      id,
      type,
      [type]: { rich_text: [{ type: 'text', plain_text: text }] },
    });
    const blocks = [
      heading('a1', 'heading_1', 'Part 1: Tones'),
      heading('a2', 'heading_2', 'Hertz and cents'),
      heading('a3', 'heading_3', 'Too deep'),
      heading('a4', 'heading_2', 'Our first scale'),
      heading('b1', 'heading_1', 'Conclusion'),
    ];
    const parts = storyContents(blocks, buildStoryLinks(blocks));

    expect(parts).toEqual([
      {
        title: 'Part 1: Tones',
        anchor: 'part-1-tones',
        sections: [
          { title: 'Hertz and cents', anchor: 'hertz-and-cents' },
          { title: 'Our first scale', anchor: 'our-first-scale' },
        ],
      },
      { title: 'Conclusion', anchor: 'conclusion', sections: [] },
    ]);

    // It opens at the top level, even while reading a section: the full table of contents, and the parts beside it.
    const top = renderToStaticMarkup(
      <ContentsPanel parts={parts} current="hertz-and-cents" contentsHref="/contents/" />,
    );
    expect(top).toContain('<a href="/contents/" class="header-menu-item contents-top-outline">Table of contents</a>');
    expect(top).toMatch(/aria-label="Parts" title="Parts"><span aria-hidden="true">›<\/span><\/button>/);
    expect(top).not.toContain('Hertz and cents');
    expect(top).toContain('Tell me what you think!');

    // The parts, with the one being read marked.
    const list = renderToStaticMarkup(<ContentsPanel parts={parts} current="hertz-and-cents" initialView="parts" />);
    expect(list).toContain('aria-label="Part 1: Tones: 2 sections, you’re here"');
    expect(list).toContain('class="contents-here"');
    expect(list).toContain(
      '<a href="#conclusion" class="header-menu-item"><span class="contents-part-title">Conclusion</span></a>',
    );

    // A part's sections, with the page being read marked.
    const sections = renderToStaticMarkup(<ContentsPanel parts={parts} current="hertz-and-cents" initialView={0} />);
    expect(sections).toContain('All parts');
    expect(sections).toContain(
      '<a href="#hertz-and-cents" class="header-menu-item is-current" aria-current="page">Hertz and cents</a>',
    );
  });
});

describe('pitch distances in the story', () => {
  const plain = (plain_text: string, extra: Partial<RichText> = {}): RichText => ({
    type: 'text',
    plain_text,
    ...extra,
  });

  it('carry both units, for the stylesheet to show the reader’s choice', () => {
    const html = renderParagraph([plain('Add 702 cents to α1.')]);

    expect(html).toContain(
      '<span class="pitch-distance"><span class="pitch-in-octaves">0.585 octaves</span><span class="pitch-in-cents">702 cents</span></span>',
    );
  });

  it('are left as written where the author marks them', () => {
    const html = renderParagraph([
      plain('an octave is '),
      plain('1200 cents', { units: 'as written' }),
      plain(' wide'),
    ]);

    expect(html).toContain('1200 cents');
    expect(html).not.toContain('pitch-distance');
  });

  it('can be written for one choice of units only', () => {
    const html = renderParagraph([
      plain('measured in cents', { units: 'cents only' }),
      plain('measured in octaves', { units: 'octaves only' }),
    ]);

    expect(html).toContain('<span class="pitch-units-cents-only">measured in cents</span>');
    expect(html).toContain('<span class="pitch-units-octaves-only">measured in ');
  });
});

describe('columns from Notion', () => {
  const column = (id: string, width_ratio?: number): Block => ({
    id,
    type: 'column',
    column: width_ratio === undefined ? {} : { width_ratio },
    has_children: true,
    children: [{ id: `${id}-p`, type: 'paragraph', paragraph: { rich_text: [text(id)] } }],
  });
  const render = (columns: Block[]) =>
    renderToStaticMarkup(
      <Reader
        story={{ ...fixture, blocks: [{ id: 'row', type: 'column_list', has_children: true, children: columns }] }}
      />,
    );

  it('gives each column its own track, however many there are', () => {
    const html = render(['a', 'b', 'c', 'd'].map((id) => column(id)));
    expect(html).toContain('--column-widths:minmax(0, 0.25fr) minmax(0, 0.25fr) minmax(0, 0.25fr) minmax(0, 0.25fr)');
  });

  it('keeps the widths set in Notion', () => {
    const html = render([column('wide', 0.6), column('narrow', 0.4)]);
    expect(html).toContain('--column-widths:minmax(0, 0.6fr) minmax(0, 0.4fr)');
  });
});
