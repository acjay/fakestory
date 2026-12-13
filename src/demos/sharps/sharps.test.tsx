import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { AddingFlatsDemo, AddingSharpsDemo, SharpsBeyond12Demo } from './SharpsDemo';
import { ADDING_FLATS, ADDING_SHARPS, captionsFromParams, letterName, SHARPS_BEYOND_12, sourceIn } from './model';

const NOTES = SHARPS_BEYOND_12.notes;

const named = (from: number, to: number) =>
  NOTES.slice(from, to).map((note, i) => `${note.label} ${letterName(from + i)}`);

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
    expect(letterName(21)).toBe('F♯𝄪');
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

describe('naming the flats', () => {
  const flats = ADDING_FLATS.notes.slice(7);

  it('goes down from F by fifths: β⁻ to ζ⁻, B♭ to G♭', () => {
    expect(flats.map((note) => `${note.label} ${letterName(note.fifths)}`)).toEqual([
      'β⁻ B♭',
      'γ⁻ E♭',
      'δ⁻ A♭',
      'ε⁻ D♭',
      'ζ⁻ G♭',
    ]);
  });

  it('puts B♭ 114 cents below B, a fifth below F', () => {
    const b = ADDING_FLATS.notes.find((note) => note.label === 'η')!;
    expect(b.cents - flats[0].cents).toBeCloseTo(113.7, 1);
    expect(flats[0].cents).toBeCloseTo(1200 - 702, 0);
  });

  it('grows each flat down from the one before, the first from α', () => {
    expect(sourceIn(ADDING_FLATS.notes, 7)).toEqual({ index: 0, direction: -1 });
    expect(sourceIn(ADDING_FLATS.notes, 8)).toEqual({ index: 7, direction: -1 });
    expect(sourceIn(ADDING_SHARPS.notes, 7)).toEqual({ index: 6, direction: 1 });
  });

  it('names β⁻ only at the step after it’s added', () => {
    expect(ADDING_FLATS.counts).toEqual([7, 8, 8, 12]);
    expect(ADDING_FLATS.named).toEqual([7, 7, 8, 12]);
    expect(ADDING_FLATS.captions).toHaveLength(4);
  });

  it('starts with the seven notes, all named', () => {
    const html = renderToStaticMarkup(<AddingFlatsDemo params={new URLSearchParams()} title="Test" />);
    expect(html.match(/class="octave-circle-name"/g)).toHaveLength(7);
    expect(html).toContain('1 of 4');
  });
});
