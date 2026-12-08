import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { AddingSharpsDemo } from './SharpsDemo';
import { ADDING_SHARPS, captionsFromParams, NOTES, sharpName } from './model';

const named = (from: number, to: number) =>
  NOTES.slice(from, to).map((note, i) => `${note.label} ${sharpName(from + i)}`);

describe('naming the sharps', () => {
  it('names the seven diatonic notes by their letters, α as F', () => {
    expect(named(0, 7)).toEqual(['α F', 'β C', 'γ G', 'δ D', 'ε A', 'ζ E', 'η B']);
  });

  it('names the eighth note, a fifth above B, F♯, then C♯ to A♯', () => {
    expect(named(7, 12)).toEqual(['θ F♯', 'ι C♯', 'κ G♯', 'λ D♯', 'μ A♯']);
    expect(NOTES[7].cents).toBeCloseTo(113.7, 1);
  });

  it('adds a sharp each time round the letters', () => {
    expect([12, 13, 14, 21].map(sharpName)).toEqual(['E♯', 'B♯', 'F𝄪', 'F♯𝄪']);
  });

  it('steps from 7 notes to 8, then 12, with a caption each', () => {
    expect(ADDING_SHARPS.counts).toEqual([7, 8, 12]);
    expect(ADDING_SHARPS.captions).toHaveLength(3);
    expect(captionsFromParams(new URLSearchParams('captions=|Second'), ADDING_SHARPS)).toEqual([
      ADDING_SHARPS.captions[0],
      'Second',
      ADDING_SHARPS.captions[2],
    ]);
  });

  it('starts with the seven notes, all named', () => {
    const adding = renderToStaticMarkup(<AddingSharpsDemo params={new URLSearchParams()} title="Test" />);
    expect(adding.match(/class="octave-circle-note"/g)).toHaveLength(7);
    expect(adding.match(/class="octave-circle-name"/g)).toHaveLength(7);
  });
});
