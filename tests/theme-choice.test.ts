import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

import { themeChoice } from '../scripts/postcss-theme-choice.ts';

const transform = (css: string) => postcss([themeChoice()]).process(css, { from: undefined }).css;
const squash = (css: string) => css.replace(/\s+/g, ' ').trim();

describe('the theme-choice stylesheet plugin', () => {
  it('keeps system dark mode unless light is chosen, and adds chosen dark', () => {
    const css = transform(
      'a { color: green; } @media (prefers-color-scheme: dark) { :root { --x: 1; } a, p b { color: lime; } }',
    );

    expect(squash(css)).toBe(
      squash(`a { color: green; }
        @media (prefers-color-scheme: dark) {
          :root:where(:not([data-theme='light'])) { --x: 1; }
          :where(:root:not([data-theme='light'])) a, :where(:root:not([data-theme='light'])) p b { color: lime; }
        }
        :root:where([data-theme='dark']) { --x: 1; }
        :where(:root[data-theme='dark']) a, :where(:root[data-theme='dark']) p b { color: lime; }`),
    );
  });

  it('leaves other media queries alone', () => {
    const css =
      '@media (max-width: 640px) { a { color: red; } } @media (prefers-color-scheme: light) { a { color: blue; } }';

    expect(transform(css)).toBe(css);
  });
});
