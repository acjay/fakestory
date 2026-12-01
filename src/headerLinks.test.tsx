import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { LinksList } from './HeaderLinks';

describe('the links menu', () => {
  it('links a preview build to its pull request, first', () => {
    const html = renderToStaticMarkup(
      <LinksList preview={{ url: 'https://github.com/acjay/fakestory/pull/100', label: 'Pull request #100' }} />,
    );

    expect(html).toMatch(
      /^<nav[^>]*><ul[^>]*><li class="header-menu-preview"><a href="https:\/\/github.com\/acjay\/fakestory\/pull\/100"/,
    );
    expect(html).toContain('Pull request #100');
  });

  it('starts with a way to get in touch', () => {
    expect(renderToStaticMarkup(<LinksList />)).toMatch(
      /^<nav[^>]*><ul[^>]*><li><a href="https:\/\/acjay.com\/contact\/#content"[^>]*>.*?Tell me what you think!<\/a>/,
    );
  });

  it('has no such link elsewhere', () => {
    expect(renderToStaticMarkup(<LinksList />)).not.toContain('header-menu-preview');
  });
});
