import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';

import { fixture } from '../src/fixture.ts';
import type { Block, RichText } from '../src/model.ts';
import { dynamicProblem, expressionRatio, withFrequency } from '../src/music/dynamicNumbers.ts';
import { Reader } from '../src/Reader.tsx';

const text = (plain_text: string): RichText => ({ type: 'text', plain_text });
const paragraph = (id: string, ...runs: RichText[]): Block => ({
  id,
  type: 'paragraph',
  paragraph: { rich_text: runs },
});
describe('dynamic number expressions', () => {
  it('stack intervals up and down from the base tone', () => {
    expect(expressionRatio('base tone')).toBe(1);
    expect(expressionRatio('base tone + octave')).toBe(2);
    expect(expressionRatio('base tone - octave')).toBe(0.5);
    expect(expressionRatio('base tone + perfect fifth')).toBe(1.5);
    expect(expressionRatio('base tone + octave + perfect fifth')).toBe(3);
    expect(expressionRatio('Base tone + 2 octaves')).toBe(4);
    expect(expressionRatio('base tone − perfect fourth')).toBe(0.75);
  });

  it('reject anything else', () => {
    expect(expressionRatio('base tone + major third')).toBeNull();
    expect(expressionRatio('octave')).toBeNull();
    expect(expressionRatio('')).toBeNull();
  });

  it('rewrite the number in the text’s own style', () => {
    expect(withFrequency('200Hz', 1, 275)).toBe('275Hz');
    expect(withFrequency('600 Hz', 3, 275)).toBe('825 Hz');
    expect(withFrequency('300Hz', 1.5, 133)).toBe('199.5Hz');
    expect(withFrequency('no number', 2, 275)).toBe('no number');
  });

  it('check the text against the expression at the default 200 Hz', () => {
    expect(dynamicProblem('400Hz', 'base tone + octave')).toBeNull();
    expect(dynamicProblem('300Hz', 'base tone + octave')).toBe(
      'the text says 300, but "base tone + octave" is 400 at the default base tone.',
    );
    expect(dynamicProblem('Hz', 'base tone')).toBe('the marked text has no number.');
    expect(dynamicProblem('200Hz', 'base tone + tritone')).toMatch(/isn't an expression we understand/);
  });
});

describe('reading dynamic numbers', () => {
  it('show the number for the reader’s base tone, as a button opening a note', () => {
    const story = {
      ...fixture,
      blocks: [paragraph('p', text('It is at '), { ...text('400Hz'), dynamic: 'base tone + octave' })],
    };
    const html = renderToStaticMarkup(createElement(Reader, { story }));

    // Tests have no saved tone, so the default 200 Hz base. No ♪: the number is the button.
    expect(html).toContain(
      'It is at <span class="footnote"><button type="button" class="footnote-text" aria-expanded="false">400Hz<span class="visually-hidden"> (about this number)</span></button>',
    );
    expect(html).not.toContain('footnote-marker');
  });
});
