import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { noteCents, parseNote } from '../../music/notes';
import { ModeExcerptsDemo } from './ModeExcerptsDemo';
import { EXCERPTS, excerptsFromParams, homeNoteFromParams, toScale } from './model';

const cents = (name: string) => noteCents(parseNote(name)!);

describe('the diatonic excerpts', () => {
  it('center one on each note of the scale, α to η', () => {
    expect(EXCERPTS.map((excerpt) => excerpt.start)).toEqual(['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η']);
  });

  it('play only notes of the scale', () => {
    for (const excerpt of EXCERPTS) {
      expect(excerpt.melody.every((note) => 'αβγδεζη'.includes(note.letter))).toBe(true);
    }
  });

  it('map each degree to the scale’s note that far above the starting note, in the nearest octave', () => {
    // A major scale on D, from the octave down, centered on β.
    const excerpt = toScale({
      start: 'β',
      mode: 'ionian',
      tempo: 60,
      bar: 4,
      pickup: 0,
      notes: [74, 73, 71, 69, 67, 66, 64, 62].map((midi, beat) => [
        beat,
        1,
        midi,
        ['1', '7', '6', '5', '4', '3', '2', '1'][beat],
      ]),
    });

    expect(excerpt.melody.map((note) => note.letter)).toEqual(['β', 'η', 'ε', 'γ', 'α', 'ζ', 'δ', 'β']);

    // Each note lower than the one before, and an octave between the first and the last.
    const pitches = excerpt.melody.map((note) => cents(note.name));
    expect(pitches.every((pitch, index) => index === 0 || pitch < pitches[index - 1])).toBe(true);
    expect(pitches[0] - pitches[7]).toBe(1200);
  });

  it('keep the melodies in one range, with a drone on the starting note under each', () => {
    for (const excerpt of EXCERPTS) {
      const pitches = excerpt.melody.map((note) => cents(note.name)).sort((a, b) => a - b);
      const middle = pitches[Math.floor(pitches.length / 2)];
      expect(Math.abs(middle - 1800)).toBeLessThanOrEqual(600);

      expect(excerpt.drone.startsWith(excerpt.start)).toBe(true);
      expect(cents(excerpt.drone)).toBeLessThanOrEqual(pitches[0]);
      expect(pitches[0] - cents(excerpt.drone)).toBeLessThan(1200);
    }
  });

  it('know where each bar starts, after any pickup, for a pulsed home note', () => {
    const byStart = Object.fromEntries(EXCERPTS.map((excerpt) => [excerpt.start, excerpt]));

    expect(byStart['β'].downbeats).toEqual([0, 2, 4, 6, 8, 10, 12, 14]); // 2/4
    expect(byStart['γ'].downbeats.slice(0, 3)).toEqual([0.5, 3.5, 6.5]); // 6/8, after an eighth-note pickup
    expect(byStart['ε'].downbeats.slice(0, 3)).toEqual([1, 5, 9]); // 2/2, after a quarter-note pickup
  });

  it('pulse the home note by default, or hold it as a drone, or leave it out', () => {
    expect(homeNoteFromParams(new URLSearchParams())).toBe('pulse');
    expect(homeNoteFromParams(new URLSearchParams('home=drone'))).toBe('drone');
    expect(homeNoteFromParams(new URLSearchParams('home=off'))).toBe('off');
  });

  it('can offer only some of them', () => {
    expect(excerptsFromParams(new URLSearchParams('start=β,ε')).map((excerpt) => excerpt.start)).toEqual(['β', 'ε']);
    expect(excerptsFromParams(new URLSearchParams())).toHaveLength(7);
  });

  it('names each excerpt’s mode after its note', () => {
    const html = renderToStaticMarkup(<ModeExcerptsDemo params={new URLSearchParams()} title="Diatonic excerpts" />);
    expect(html).toContain('aria-label="Play the excerpt centered on α, in the Lydian mode"');
    expect(html).toContain('<span class="mode-excerpts-mode">(Locrian)</span>');
    // The home note's options, in the standard joined selector.
    expect(html).toContain('class="demo-segmented demo-segmented-compact" role="group"');
  });
});
