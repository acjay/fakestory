import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { greekLetterTitle, katexWithGreekLetterTitles, withGreekLetterTitles } from './greekLetters';
import { MathExpression } from './MathExpression';

describe('Greek letter tooltips', () => {
  it('names each letter and its place in the alphabet', () => {
    expect(greekLetterTitle('α')).toBe('alpha: 1st Greek letter');
    expect(greekLetterTitle('β')).toBe('beta: 2nd Greek letter');
    expect(greekLetterTitle('γ')).toBe('gamma: 3rd Greek letter');
    expect(greekLetterTitle('η')).toBe('eta: 7th Greek letter');
    expect(greekLetterTitle('φ')).toBe('phi: 21st Greek letter');
    expect(greekLetterTitle('χ')).toBe('chi: 22nd Greek letter');
    expect(greekLetterTitle('ψ')).toBe('psi: 23rd Greek letter');
    expect(greekLetterTitle('ω')).toBe('omega: 24th Greek letter');
  });

  it('knows other shapes of the same letter, and capitals', () => {
    expect(greekLetterTitle('ϵ')).toBe('epsilon: 5th Greek letter');
    expect(greekLetterTitle('ϕ')).toBe('phi: 21st Greek letter');
    expect(greekLetterTitle('ς')).toBe('sigma: 18th Greek letter');
    expect(greekLetterTitle('Δ')).toBe('capital delta: 4th Greek letter');
    expect(greekLetterTitle('a')).toBeUndefined();
  });

  it('wraps Greek letters in text', () => {
    const html = renderToStaticMarkup(<>{withGreekLetterTitles('from α to β')}</>);

    expect(html).toBe(
      'from <span title="alpha: 1st Greek letter">α</span> to <span title="beta: 2nd Greek letter">β</span>',
    );
    expect(withGreekLetterTitles('no letters')).toBe('no letters');
  });

  it('adds tooltips to KaTeX, one per letter, leaving its MathML alone', () => {
    const html = renderToStaticMarkup(<MathExpression expression="\alpha_1 + \phi\varepsilon" />);
    const [mathml, visible] = html.split('<span class="katex-html"');

    expect(mathml).not.toContain('title=');
    expect(visible).toContain('<span title="alpha: 1st Greek letter">α</span>');
    expect(visible).toContain(
      '<span title="phi: 21st Greek letter">ϕ</span><span title="epsilon: 5th Greek letter">ε</span>',
    );
  });

  it('leaves KaTeX without its HTML part as it is', () => {
    expect(katexWithGreekLetterTitles('<math><mi>α</mi></math>')).toBe('<math><mi>α</mi></math>');
  });
});
