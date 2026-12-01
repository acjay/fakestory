import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { DevMenu, DevPanel } from './DevMenu';
import { LinksList } from './HeaderLinks';

describe('the links menu', () => {
  it('starts with a way to get in touch', () => {
    expect(renderToStaticMarkup(<LinksList />)).toMatch(
      /^<nav[^>]*><ul[^>]*><li><a href="https:\/\/acjay.com\/contact\/#content"[^>]*>.*?Tell me what you think!<\/a>/,
    );
  });

  it('leaves the pull request to the dev menu', () => {
    expect(renderToStaticMarkup(<LinksList />)).not.toContain('Pull request');
  });
});

describe('the dev menu', () => {
  it('links to the pull request, then switches unreleased sections', () => {
    const html = renderToStaticMarkup(
      <DevPanel preview={{ url: 'https://github.com/acjay/fakestory/pull/100', label: 'Pull request #100' }} />,
    );

    expect(html).toMatch(/<a href="https:\/\/github.com\/acjay\/fakestory\/pull\/100"[^>]*>.*Pull request #100<\/a>/);
    expect(html).toContain('Unreleased sections');
    expect(html).toMatch(/<button type="button" aria-pressed="false">On<\/button>/);
  });

  it('is left out of pages drawn ahead of time, and of builds that aren’t previews', () => {
    expect(renderToStaticMarkup(<DevMenu />)).toBe('');
  });
});
