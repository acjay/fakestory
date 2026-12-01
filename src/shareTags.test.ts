import { describe, expect, it } from 'vitest';

import type { Block } from './model';
import { pageDescription, shareTags, SITE_DESCRIPTION } from './shareTags';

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

  it('describe a page by the start of its first paragraph, cut at a word', () => {
    const heading: Block = { id: 'h', type: 'heading_2', heading_2: { rich_text: [] } };
    const long = 'word '.repeat(60).trim() + '.';

    expect(pageDescription([heading, paragraph(''), paragraph('Short and sweet.')])).toBe('Short and sweet.');
    expect(pageDescription([paragraph(long)])).toMatch(/^(word ){39}word…$/);
    expect(pageDescription([heading])).toBe(SITE_DESCRIPTION);
  });
});
