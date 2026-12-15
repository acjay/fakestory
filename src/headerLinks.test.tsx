import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { DevMenu, DevPanel } from './DevMenu';
import { MenuLinks } from './HeaderLinks';

describe('the links at the foot of the main menu', () => {
  it('lists the demos, then a way to get in touch', () => {
    const html = renderToStaticMarkup(<MenuLinks />);

    expect(html).toMatch(
      /<a href="\/demos\/"[^>]*>.*?Interactive demos<\/a>.*<a href="https:\/\/acjay.com\/contact\/#content"[^>]*>.*?Tell me what you think!<\/a>/,
    );
  });

  it('adds the pull request only once the page runs, on a preview build', () => {
    // Drawn ahead of time (as here), there's none, so pages drawn then match the first render.
    expect(renderToStaticMarkup(<MenuLinks />)).not.toContain('Pull request');
  });
});

describe('the dev menu', () => {
  it('switches unreleased sections', () => {
    const html = renderToStaticMarkup(<DevPanel />);

    expect(html).toContain('Unreleased sections');
    expect(html).toMatch(/<button type="button" aria-pressed="false">On<\/button>/);
    expect(html).not.toContain('Pull request');
  });

  it('is left out of pages drawn ahead of time, and of builds that aren’t previews', () => {
    expect(renderToStaticMarkup(<DevMenu />)).toBe('');
  });
});
