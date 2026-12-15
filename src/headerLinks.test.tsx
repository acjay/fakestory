import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { MenuLinks } from './HeaderLinks';
import { UnreleasedSwitch } from './PreviewTools';

describe('the links at the foot of the main menu', () => {
  it('lists the demos, then a way to get in touch', () => {
    const html = renderToStaticMarkup(<MenuLinks />);

    expect(html).toMatch(
      /<a href="\/demos\/"[^>]*>Interactive demos<\/a>.*<a href="https:\/\/acjay.com\/contact\/#content"[^>]*>Tell me what you think!<\/a>/,
    );
  });

  it('adds the preview tools only once the page runs, on a preview build', () => {
    // Drawn ahead of time (as here), there are none, so pages drawn then match the first render.
    const html = renderToStaticMarkup(<MenuLinks />);
    expect(html).not.toContain('Pull request');
    expect(html).not.toContain('Unreleased sections');
  });
});

describe('the switch for unreleased sections', () => {
  it('turns them on or off', () => {
    const html = renderToStaticMarkup(<UnreleasedSwitch />);

    expect(html).toContain('Unreleased sections');
    expect(html).toMatch(/<button type="button" aria-pressed="false">On<\/button>/);
  });
});
