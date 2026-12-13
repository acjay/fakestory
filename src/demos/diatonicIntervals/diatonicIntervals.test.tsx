import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { DiatonicIntervalsDemo } from './DiatonicIntervalsDemo';
import { isOneLetterApart, lettersFromParams, spanBetween } from './model';
import { legsBetween } from './useSpanMotion';

const counts = (first: string, second: string) => {
  const { interval, diatonic, chromatic } = spanBetween(first, second);
  return { short: interval.short, diatonic: diatonic.length, chromatic: chromatic.length };
};

describe('spanBetween', () => {
  it('counts the notes spanned, both ends included', () => {
    expect(counts('C', 'E')).toEqual({ short: 'M3', diatonic: 3, chromatic: 5 });
    expect(counts('E', 'F')).toEqual({ short: 'm2', diatonic: 2, chromatic: 2 });
    expect(counts('C', 'G')).toEqual({ short: 'P5', diatonic: 5, chromatic: 8 });
    expect(counts('B', 'F')).toEqual({ short: 'd5', diatonic: 5, chromatic: 7 });
    expect(counts('F', 'B')).toEqual({ short: 'A4', diatonic: 4, chromatic: 7 });
  });

  it('goes up past the top of the circle', () => {
    expect(counts('A', 'D')).toEqual({ short: 'P4', diatonic: 4, chromatic: 6 });
    expect(counts('D', 'C')).toEqual({ short: 'm7', diatonic: 7, chromatic: 11 });
  });

  it('counts a unison as one note and no steps', () => {
    expect(counts('G', 'G')).toEqual({ short: 'P1', diatonic: 1, chromatic: 1 });
  });

  it('runs from the first note to the second, in order', () => {
    const places = spanBetween('E', 'A').chromatic.map((place) => place.cents);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(places[0]).toBeLessThan(1200);
    expect(places.at(-1)).toBeGreaterThan(1200);
  });
});

describe('the diatonic interval names demo', () => {
  const render = (query = '') =>
    renderToStaticMarkup(<DiatonicIntervalsDemo params={new URLSearchParams(query)} title="Test" />);

  it('reads its notes from the URL, ignoring sharps and flats', () => {
    expect(lettersFromParams(new URLSearchParams('notes=F%23,Bb'))).toEqual(['F', 'B']);
    expect(lettersFromParams(new URLSearchParams(''))).toEqual(['C', 'E']);
  });

  it('tabulates C up to E', () => {
    const html = render();
    expect(html).toContain('C up to E: <strong>major third</strong> (M3)');
    expect(html).not.toContain('<th scope="row">Interval</th>');
    expect(html).toContain('<th scope="row">Diatonic steps taken</th><td>2</td>');
    expect(html).toContain('<th scope="row">Diatonic notes spanned</th><td>3</td>');
    expect(html).toContain('<th scope="row">Chromatic steps taken</th><td>4</td>');
    expect(html).toContain('<th scope="row">Chromatic notes spanned</th><td>5</td>');
  });

  it('draws the five sharps unlabeled, and one hop per chromatic step', () => {
    const html = render('notes=C,G');
    expect(html.match(/class="diatonic-intervals-sharp"/g)).toHaveLength(5);
    expect(html.match(/class="diatonic-intervals-hop"/g)).toHaveLength(7);
    expect(html).not.toContain('♯');
  });

  it('offers a two-way dial: note 1 down the side, note 2 across the top, intervals in the body', () => {
    const html = render('notes=C,E&picker=dial');
    expect(html).not.toContain('interval-names-pickers');
    // Rows B, C, D for note 1; columns D, E, F for note 2; the middle is C up to E.
    expect(html).toContain('aria-label="Make the bottom note B"');
    expect(html).toContain('aria-label="Make the bottom note D"');
    expect(html).toContain('aria-label="Make the top note D"');
    expect(html).toContain('aria-label="Make the top note F"');
    expect(html).toContain('aria-label="C up to E: M3">M3</output>');
    expect(html).toContain('aria-label="B up to F: d5"');
    expect(html).toContain('aria-label="D up to D: P1"');
  });

  it('offers to swap the notes, inverting the interval', () => {
    expect(render('notes=C,E&picker=dial')).toContain('aria-label="Swap the notes, to invert the interval: E up to C"');
  });

  it('offers to expand each axis to all seven notes', () => {
    const html = render('notes=C,E&picker=dial');
    expect(html).toContain('aria-expanded="false" aria-label="Show all seven top notes"');
    expect(html).toContain('aria-expanded="false" aria-label="Show all seven bottom notes"');
  });

  it('wraps the dial round from G to A', () => {
    const html = render('notes=A,G&picker=dial');
    expect(html).toContain('aria-label="Make the bottom note G"');
    expect(html).toContain('aria-label="Make the top note A"');
  });

  it('tells a one-letter move from a jump', () => {
    expect(isOneLetterApart(['C', 'E'], ['C', 'F'])).toBe(true);
    expect(isOneLetterApart(['C', 'E'], ['B', 'E'])).toBe(true);
    // Round from G to A.
    expect(isOneLetterApart(['G', 'C'], ['A', 'C'])).toBe(true);
    expect(isOneLetterApart(['C', 'E'], ['C', 'G'])).toBe(false);
    // A swap moves both.
    expect(isOneLetterApart(['C', 'E'], ['E', 'C'])).toBe(false);
  });

  it('eases one end for a one-step move, and resets for anything else', () => {
    const at = { low: 7, high: 11, reach: 1 }; // C up to E: C is 7 steps from F, E 4 more
    // E → F: the top moves one step.
    expect(legsBetween(at, { low: 7, steps: 5 }, true).map((leg) => leg.to)).toEqual([{ low: 7, high: 12, reach: 1 }]);
    // C → G: fold back to a tick before C, slide it to G (the near way round, below F), sweep up to E.
    expect(legsBetween(at, { low: 2, steps: 9 }, false).map((leg) => leg.to)).toEqual([
      { low: 7, high: 7, reach: -1 },
      { low: 2, high: 2, reach: -1 },
      { low: 2, high: 11, reach: 1 },
    ]);
    // B → C with C at the bottom: one letter, but the interval wraps from a seventh to a unison, so it resets.
    expect(legsBetween({ low: 7, high: 18, reach: 1 }, { low: 7, steps: 0 }, true)).toHaveLength(3);
  });
});
