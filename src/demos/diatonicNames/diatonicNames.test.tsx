import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { DiatonicNamesDemo } from './DiatonicNamesDemo';
import { BY_PITCH, captionsFromParams, letterPlaces, namedNotes, REAL_A } from './model';

const lettersFor = (aNote: string) =>
  Object.fromEntries(namedNotes(aNote).map(({ letter, note }) => [note.label, letter]));

describe('naming the diatonic notes', () => {
  it('orders the scale by pitch from α', () => {
    expect(BY_PITCH.map((note) => note.label)).toEqual(['α', 'γ', 'ε', 'η', 'β', 'δ', 'ζ']);
  });

  it('names them A to G from α in the hypothetical scheme', () => {
    expect(lettersFor('α')).toEqual({ α: 'A', γ: 'B', ε: 'C', η: 'D', β: 'E', δ: 'F', ζ: 'G' });
  });

  it('names ε A in the real scheme, so α is F and β is C', () => {
    expect(lettersFor(REAL_A)).toEqual({ ε: 'A', η: 'B', β: 'C', δ: 'D', ζ: 'E', α: 'F', γ: 'G' });
  });

  it('floats every letter clockwise, from its hypothetical note to its real one', () => {
    const start = letterPlaces(0);
    const end = letterPlaces(1);
    const realCents = Object.fromEntries(namedNotes(REAL_A).map(({ letter, note }) => [letter, note.cents]));

    start.forEach((place, i) => {
      expect(end[i].cents).toBeGreaterThan(place.cents);
      expect(end[i].cents % 1200).toBeCloseTo(realCents[place.letter]);
    });
    expect(start.map((place) => place.cents)).toEqual(BY_PITCH.map((note) => note.cents));
  });

  it('takes captions from the URL, keeping the defaults for any left out', () => {
    const captions = captionsFromParams(new URLSearchParams('captions=First||Third'));
    expect(captions).toHaveLength(4);
    expect(captions[0]).toBe('First');
    expect(captions[1]).toContain('702');
    expect(captions[2]).toBe('Third');
    expect(captions[3]).toContain('real');
  });

  it('starts with α alone, and no letters', () => {
    const html = renderToStaticMarkup(<DiatonicNamesDemo params={new URLSearchParams()} title="Test" />);
    expect(html.match(/class="octave-circle-note"/g)).toHaveLength(1);
    expect(html).not.toContain('octave-circle-name');
    expect(html).toContain('1 of 4');
  });
});
