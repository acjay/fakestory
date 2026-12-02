import { describe, expect, it } from 'vitest';

import type { Block } from './model';
import { firstSentence, pageDescription, shareTags, SITE_DESCRIPTION } from './shareTags';

const paragraph = (text: string): Block => ({
  id: 'p',
  type: 'paragraph',
  paragraph: { rich_text: [{ type: 'text', plain_text: text }] },
});

describe('link preview tags', () => {
  it('give the page’s title, description, address and the share image', () => {
    const html = shareTags({ title: 'Hertz & cents', path: '/hertz-and-cents/', description: 'Say "hi".' });

    expect(html).toContain('<meta property="og:title" content="Hertz &amp; cents" />');
    expect(html).toContain('<meta property="og:description" content="Say &quot;hi&quot;." />');
    expect(html).toContain('<meta property="og:url" content="https://fakestory.music/hertz-and-cents/" />');
    expect(html).toContain('<meta property="og:image" content="https://fakestory.music/share.png" />');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(html).toContain('<link rel="canonical" href="https://fakestory.music/hertz-and-cents/" />');
  });

  it('describe a page by the first sentence of its first paragraph', () => {
    const heading: Block = { id: 'h', type: 'heading_2', heading_2: { rich_text: [] } };

    expect(pageDescription([heading, paragraph(''), paragraph('Short and sweet. Then more.')])).toBe(
      'Short and sweet.',
    );
    expect(pageDescription([heading])).toBe(SITE_DESCRIPTION);
  });

  it('find the end of the first sentence, past abbreviations and into closing quotes', () => {
    expect(firstSentence('Is it? Yes.')).toBe('Is it?');
    expect(firstSentence('He called it “the map.” Then left.')).toBe('He called it “the map.”');
    expect(firstSentence('Some notes, e.g. α1, are home. Others aren’t.')).toBe('Some notes, e.g. α1, are home.');
    expect(firstSentence('A ratio of 1.5 is a fifth. Next.')).toBe('A ratio of 1.5 is a fifth.');
    expect(firstSentence('No ending at all')).toBe('No ending at all');
  });

  it('cut a first sentence that runs on, at a word', () => {
    const long = 'word '.repeat(80).trim() + '.';

    expect(firstSentence(long)).toMatch(/^(?:word ){59}word…$/);
  });
});
