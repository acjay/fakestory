import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { withAccidentals } from '../src/music/accidentals.ts';
import type { RichText } from '../src/model.ts';
import { fixture } from '../src/fixture.ts';
import { Reader } from '../src/Reader.tsx';

describe('sharps and flats', () => {
  it('get their symbols', () => {
    expect(withAccidentals('A#/Bb major')).toBe('A♯/B♭ major');
    expect(withAccidentals('A-major (A, B, C#, D, E, F#, G#)')).toBe('A-major (A, B, C♯, D, E, F♯, G♯)');
    expect(withAccidentals('B-flat (Bb), and Ab.')).toBe('B-flat (B♭), and A♭.');
  });

  it('only on a note letter standing alone, with one sign', () => {
    expect(withAccidentals('Abe, Bbb, C##, H#, xAb, Ab1')).toBe('Abe, Bbb, C##, H#, xAb, Ab1');
    expect(withAccidentals('A, B and C')).toBe('A, B and C');
  });

  it('in the story’s text, but not its code', () => {
    const render = (run: RichText) =>
      renderToStaticMarkup(
        createElement(Reader, {
          story: { ...fixture, blocks: [{ id: 'p', type: 'paragraph', paragraph: { rich_text: [run] } }] },
        }),
      );

    expect(render({ type: 'text', plain_text: 'From F# to Bb' })).toContain('From F♯ to B♭');
    expect(render({ type: 'text', plain_text: 'F#', annotations: { code: true } })).toContain('<code>F#</code>');
  });
});
