import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { termFinder } from './glossary';
import type { Block, RichText, Story } from './model';
import { Reader } from './Reader';
import { SectionReader } from './SectionReader';

const text = (content: string, extra: Partial<RichText> = {}): RichText => ({
  type: 'text',
  plain_text: content,
  ...extra,
});

const glossary: Story['glossary'] = {
  fifth: { name: 'fifth', definition: [text('An interval.')] },
  'perfect-fifth': { name: 'perfect fifth', definition: [text('A fifth in Pythagorean tuning.')] },
  'pythagorean-tuning': { name: 'Pythagorean tuning', definition: [text('Tuning by perfect fifths.')] },
};

describe('finding glossary terms', () => {
  const find = termFinder(glossary);

  it('finds whole words in any case, and plurals', () => {
    expect(find('Two Perfect Fifths, a fifth, and fifthly.')).toEqual([
      'Two ',
      { termId: 'perfect-fifth', text: 'Perfect Fifths' },
      ', a ',
      { termId: 'fifth', text: 'fifth' },
      ', and fifthly.',
    ]);
  });

  it('matches terms across line breaks and extra spaces', () => {
    expect(find('perfect  fifth')).toEqual([{ termId: 'perfect-fifth', text: 'perfect  fifth' }]);
  });

  it('finds terms by their other names', () => {
    const withSynonyms = termFinder({
      'perfect-fifth': { name: 'perfect fifth', synonyms: ['P5', 'just fifth'], definition: [] },
    });

    expect(withSynonyms('A P5, or just fifths.')).toEqual([
      'A ',
      { termId: 'perfect-fifth', text: 'P5' },
      ', or ',
      { termId: 'perfect-fifth', text: 'just fifths' },
      '.',
    ]);
  });

  it('finds "-ies" plurals, and only the written form of a "(sic)" entry', () => {
    const find = termFinder({
      frequency: { name: 'frequency', definition: [] },
      pythagoras: { name: 'Pythagoras', verbatim: true, definition: [] },
    });

    expect(find('Frequencies, Pythagoras, Pythagorases.')).toEqual([
      { termId: 'frequency', text: 'Frequencies' },
      ', ',
      { termId: 'pythagoras', text: 'Pythagoras' },
      ', Pythagorases.',
    ]);
  });

  it('leaves text alone when there is no glossary', () => {
    expect(termFinder({})('perfect fifth')).toEqual(['perfect fifth']);
  });
});

describe('glossary terms in the story', () => {
  const render = (blocks: Block[]) =>
    renderToStaticMarkup(<Reader story={{ title: 'T', blocks, glossary, footnotes: {} }} />);
  const paragraph = (...runs: RichText[]): Block => ({ id: 'p', type: 'paragraph', paragraph: { rich_text: runs } });

  it('open their definitions, unmarked', () => {
    const html = render([paragraph(text('A perfect fifth.'))]);

    expect(html).toContain(
      '<p>A <span class="glossary"><button type="button" class="glossary-term" aria-expanded="false">perfect fifth</button></span>.</p>',
    );
  });

  it('stay plain in headings, links and code', () => {
    const html = render([
      { id: 'h', type: 'heading_2', heading_2: { rich_text: [text('The fifth')] } },
      paragraph(
        text('a fifth', { href: 'https://example.com/' }),
        text(' and '),
        text('fifth', { annotations: { code: true } }),
      ),
    ]);

    expect(html).not.toContain('glossary-term');
  });
});

describe('glossary terms with a footnote', () => {
  it('open the footnote, not the term', () => {
    const blocks: Block[] = [
      {
        id: 'p',
        type: 'paragraph',
        paragraph: { rich_text: [text('Called '), text('Pythagorean tuning', { footnote: 'n' })] },
      },
    ];
    const html = renderToStaticMarkup(
      <Reader story={{ title: 'T', blocks, glossary, footnotes: { n: [text('A note.')] } }} />,
    );

    expect(html).toContain('class="footnote"');
    expect(html).not.toContain('glossary-term');
  });
});

describe('the glossary page', () => {
  it('lists the terms alphabetically, linking terms in definitions to their entries', () => {
    const html = renderToStaticMarkup(
      <SectionReader story={{ title: 'T', blocks: [], glossary, footnotes: {} }} pageId="glossary" />,
    );

    const order = [...html.matchAll(/<dt>(?<term>[^<]+)<\/dt>/g)].map((match) => match.groups!.term);
    expect(order).toEqual(['Fifth', 'Perfect fifth', 'Pythagorean tuning']);
    expect(html).toContain('<div id="perfect-fifth" class="glossary-entry">');
    expect(html).toContain('A <a href="#fifth">fifth</a> in <a href="#pythagorean-tuning">Pythagorean tuning</a>.');
  });
});
