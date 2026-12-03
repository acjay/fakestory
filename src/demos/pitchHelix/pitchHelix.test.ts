import { describe, expect, it } from 'vitest';

import {
  helixNotes,
  HIGHEST_HERTZ,
  LOWEST_HERTZ,
  nearestIndex,
  OCTAVE_HEIGHT,
  place,
  sizeFromParams,
  startIndexFromParams,
} from './model';

const params = (query: string) => new URLSearchParams(query);

describe('the pitch helix’s notes', () => {
  const notes = helixNotes(5, 200);

  it('are the pentatonic scale in order of pitch, α γ ε β δ in each octave', () => {
    const home = notes.filter((each) => each.label.endsWith('1') && !each.label.endsWith('-1'));
    expect(home.map((each) => each.label)).toEqual(['α1', 'γ1', 'ε1', 'β1', 'δ1']);
    expect(notes.every((each, i) => i === 0 || each.cents > notes[i - 1].cents)).toBe(true);
  });

  it('reach from the lowest note the ear can hear to the highest', () => {
    expect(notes[0].hertz).toBeGreaterThanOrEqual(LOWEST_HERTZ);
    expect(notes.at(-1)!.hertz).toBeLessThanOrEqual(HIGHEST_HERTZ);

    // The next note out either way would be past hearing: δ, a fifth below α, and γ, past δ.
    expect(notes[0].label).toBe('δ-3');
    expect(notes[0].hertz / 2).toBeLessThan(LOWEST_HERTZ);
    expect(notes.at(-1)!.hertz * (9 / 8)).toBeGreaterThan(HIGHEST_HERTZ);
  });

  it('follow the base tone, keeping each note’s pitch above it', () => {
    const higher = helixNotes(5, 400);
    const γ1 = (list: typeof notes) => list.find((each) => each.label === 'γ1')!;
    expect(γ1(higher).cents).toBeCloseTo(γ1(notes).cents);
    expect(γ1(higher).hertz).toBeCloseTo(450);
    expect(higher[0].hertz).toBeGreaterThanOrEqual(LOWEST_HERTZ);
  });

  it('come in 5, 7 or 12 per octave', () => {
    expect(sizeFromParams(params(''))).toBe(5);
    expect(sizeFromParams(params('size=7'))).toBe(7);
    expect(sizeFromParams(params('size=12'))).toBe(12);
    expect(sizeFromParams(params('size=6'))).toBe(5);
  });

  it('start at α1, or the note the URL names', () => {
    expect(notes[startIndexFromParams(params(''), notes)].label).toBe('α1');
    expect(notes[startIndexFromParams(params('start=γ2'), notes)].label).toBe('γ2');

    // Not in the pentatonic scale: α1.
    expect(notes[startIndexFromParams(params('start=ζ1'), notes)].label).toBe('α1');
  });

  it('find the nearest note to a pitch', () => {
    expect(notes[nearestIndex(notes, 210)].label).toBe('γ1');
  });
});

describe('where the helix draws a pitch', () => {
  it('puts the front note at the middle, at the very front', () => {
    expect(place(204, 204)).toEqual({ x: -0, y: 0, depth: 1 });
  });

  it('lines up every octave of a pitch class in one column, an octave’s height apart', () => {
    for (const view of [0, 150, 700]) {
      const lower = place(204, view);
      const upper = place(204 + 1200, view);
      expect(upper.x).toBeCloseTo(lower.x);
      expect(upper.depth).toBeCloseTo(lower.depth);
      expect(lower.y - upper.y).toBeCloseTo(OCTAVE_HEIGHT * Math.cos((20 * Math.PI) / 180));
    }
  });

  it('puts the note a half octave away at the back', () => {
    expect(place(600, 0).depth).toBeCloseTo(-1);
  });
});
