import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { AddingSharpsDemo, SharpsBeyond12Demo } from './SharpsDemo';
import { ADDING_SHARPS, captionsFromParams, NOTES, sharpName, SHARPS_BEYOND_12 } from './model';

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

  it('goes on to E♯ and B♯, then the double sharps from F𝄪, then F♯𝄪', () => {
    expect(named(12, 15).map((each) => each.split(' ')[1])).toEqual(['E♯', 'B♯', 'F𝄪']);
    expect(named(15, 21).map((each) => each.split(' ')[1])).toEqual(['C𝄪', 'G𝄪', 'D𝄪', 'A𝄪', 'E𝄪', 'B𝄪']);
    expect(sharpName(21)).toBe('F♯𝄪');
  });

  it('puts E♯ a comma (about 24 cents) above F', () => {
    expect(NOTES[12].cents - NOTES[0].cents).toBeCloseTo(23.5, 1);
  });

  it('steps through the counts each demo asks for, with a caption each', () => {
    expect(ADDING_SHARPS.counts).toEqual([7, 8, 12]);
    expect(SHARPS_BEYOND_12.counts).toEqual([12, 14, 15, 21, 22]);
    for (const plan of [ADDING_SHARPS, SHARPS_BEYOND_12]) {
      expect(plan.captions).toHaveLength(plan.counts.length);
    }
    expect(captionsFromParams(new URLSearchParams('captions=|Second'), ADDING_SHARPS)).toEqual([
      ADDING_SHARPS.captions[0],
      'Second',
      ADDING_SHARPS.captions[2],
    ]);
  });

  it('starts with each demo’s first notes, all named', () => {
    const adding = renderToStaticMarkup(<AddingSharpsDemo params={new URLSearchParams()} title="Test" />);
    expect(adding.match(/class="octave-circle-note"/g)).toHaveLength(7);
    expect(adding.match(/class="octave-circle-name"/g)).toHaveLength(7);

    const beyond = renderToStaticMarkup(<SharpsBeyond12Demo params={new URLSearchParams()} title="Test" />);
    expect(beyond.match(/class="octave-circle-note"/g)).toHaveLength(12);
    expect(beyond).toContain('μ is A♯');
  });
});
