import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { demoFromUrl } from '../registry';
import { PureToneDemo } from './PureToneDemo';

describe('the pure tone demo', () => {
  it('is embedded from its URL', () => {
    expect(demoFromUrl('https://fakestory.alanjay1.workers.dev/demos/pure-tone/?frequency=400')?.slug).toBe(
      'pure-tone',
    );
  });

  it('starts at its URL’s settings, with the wave ready to play', () => {
    const html = renderToStaticMarkup(
      <PureToneDemo params={new URLSearchParams('frequency=400&amplitude=80')} title="Pure tone" />,
    );

    expect(html).toContain('400 Hz</output>');
    expect(html).toContain('80%</output>');
    expect(html).toContain('▶ Play · 5 seconds');
    expect(html).toContain('0.0 / 5.0 s');
    expect(html).toContain('class="pure-tone-future" points="');
  });
});
