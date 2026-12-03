import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { glossaryUsages, sentencesOf, usageHref, type TermUsage } from './glossaryUsages';
import type { Block, RichText, Story } from './model';
import { SectionReader } from './SectionReader';
import type { SectionPage } from './sectionPages';

const text = (content: string, extra: Partial<RichText> = {}): RichText => ({
  type: 'text',
  plain_text: content,
  ...extra,
});
const math = (expression: string): RichText => ({ type: 'equation', plain_text: expression, equation: { expression } });
const paragraph = (id: string, ...runs: RichText[]): Block => ({
  id,
  type: 'paragraph',
  paragraph: { rich_text: runs },
});
const heading = (id: string, words: string, type = 'heading_2'): Block => ({
  id,
  type,
  [type]: { rich_text: [text(words)] },
});

const glossary: Story['glossary'] = {
  octave: { name: 'octave', definition: [text('Double the frequency.')], introducedIn: 'p-intro' },
  pitch: { name: 'pitch', definition: [text('Highness or lowness.')] },
};

const page = (id: string, blocks: Block[], partTitle: string | null = 'Part 1: Tones'): SectionPage => ({
  id,
  title: id,
  partTitle,
  blocks,
});

describe('where glossary terms are used', () => {
  it('lists each sentence a term is in, once, with its page, where it is introduced first', () => {
    const usages = glossaryUsages(
      [
        page('early', [paragraph('p1', text('An octave is high. Two octaves, an octave and an octave, are higher.'))]),
        page('later', [paragraph('p-intro', text('Some pitch. We call it an octave.'))]),
      ],
      glossary,
    );

    expect(
      usages.get('octave')?.map(({ pageId, sentence, isIntroduction }) => [pageId, sentence, isIntroduction]),
    ).toEqual([
      ['later', 'We call it an octave.', true],
      ['early', 'An octave is high.', false],
      ['early', 'Two octaves, an octave and an octave, are higher.', false],
    ]);
    expect(usages.get('octave')?.[2].uses).toEqual([
      { start: 4, end: 11 },
      { start: 16, end: 22 },
      { start: 30, end: 36 },
    ]);
    expect(usages.get('pitch')?.map((usage) => usage.sentence)).toEqual(['Some pitch.']);
  });

  it('finds terms where the reader links them: not in headings, links, code, or left-out sections', () => {
    const usages = glossaryUsages(
      [
        page('a', [
          heading('h', 'Pitch'),
          paragraph(
            'p1',
            text('A pitch', { href: 'https://example.com' }),
            text(' and '),
            text('pitch', { annotations: { code: true } }),
          ),
          { ...heading('gone', 'Pitch, left out'), left_out: true },
        ]),
      ],
      glossary,
    );

    expect(usages.get('pitch')).toBeUndefined();
  });

  it('counts a term in a link where it is introduced', () => {
    const usages = glossaryUsages(
      [
        page('a', [
          paragraph('p-intro', text('This is an '), text('octave', { href: 'https://example.com/octave' }), text('.')),
        ]),
      ],
      glossary,
    );

    expect(usages.get('octave')).toMatchObject([{ sentence: 'This is an octave.', isIntroduction: true }]);
  });

  it('keeps the math in a sentence, by where it is', () => {
    const usages = glossaryUsages(
      [page('a', [paragraph('p1', text('It is an octave above '), math('\\alpha_1'), text(', exactly.'))])],
      glossary,
    );

    expect(usages.get('octave')?.[0].math).toEqual([{ start: 22, end: 30, expression: '\\alpha_1' }]);
  });
});

describe('sentences', () => {
  it('splits text into trimmed sentences, with where each is', () => {
    expect(sentencesOf('One “two”. Three?  Four.')).toEqual([
      { text: 'One “two”.', start: 0, end: 10 },
      { text: 'Three?', start: 11, end: 17 },
      { text: 'Four.', start: 19, end: 24 },
    ]);
  });
});

describe('a usage’s address', () => {
  const usage = (sentence: string, extra: Partial<TermUsage> = {}): TermUsage => ({
    pageId: 'the-octave',
    pageTitle: 'The octave',
    partTitle: null,
    sentence,
    uses: [],
    math: [],
    isIntroduction: false,
    ...extra,
  });

  it('finds a short sentence whole, with its dashes and commas encoded', () => {
    expect(usageHref(usage('A well-known, short one.'))).toBe(
      '/the-octave/#:~:text=A%20well%2Dknown%2C%20short%20one.',
    );
  });

  it('finds a long sentence by its first and last words', () => {
    expect(usageHref(usage('One two three four five six seven eight nine ten.'))).toBe(
      '/the-octave/#:~:text=One%20two%20three%20four,seven%20eight%20nine%20ten.',
    );
  });

  it('leaves out the math, which reads differently on the page', () => {
    const sentence = 'It is above \\alpha_1 now.';
    expect(usageHref(usage(sentence, { math: [{ start: 12, end: 20, expression: '\\alpha_1' }] }))).toBe(
      '/the-octave/#:~:text=It%20is%20above,now.',
    );
  });
});

describe('the glossary page’s usages', () => {
  it('makes a used term a button showing how many usages it has', () => {
    const blocks = [
      heading('part', 'Part 1: Tones', 'heading_1'),
      paragraph('p-intro', text('An octave. Another octave.')),
    ];
    const html = renderToStaticMarkup(
      <SectionReader story={{ title: 'T', blocks, glossary, footnotes: {} }} pageId="glossary" />,
    );

    expect(html).toContain('aria-expanded="false" aria-controls="octave-usages"');
    expect(html).toContain('<span>Octave</span><span class="glossary-usage-count">2 usages</span>');
    expect(html).toContain('<dt>Pitch</dt>');
  });
});
