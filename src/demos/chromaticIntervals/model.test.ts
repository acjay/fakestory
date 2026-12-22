import { describe, expect, it } from 'vitest';

import { chromaticNotesFromParams, chromaticSpan, noteAtStep, stepOf } from './model';

const note = (letter: string, accidentals = 0) => ({ letter, accidentals });

describe('interval names in the chromatic scale', () => {
  it('places each note on the twelve-note circle, a flat on the sharp below it', () => {
    expect(stepOf(note('F'))).toBe(0);
    expect(stepOf(note('F', 1))).toBe(1);
    expect(stepOf(note('G', -1))).toBe(1);
    expect(stepOf(note('E'))).toBe(11);
    expect(stepOf(note('E', 1))).toBe(0);
    expect(stepOf(note('F', -1))).toBe(11);
    expect(noteAtStep(13)).toBe(noteAtStep(1));
  });

  it('counts the letters and the chromatic steps', () => {
    expect(chromaticSpan(note('C'), note('E'))).toMatchObject({ letters: ['C', 'D', 'E'], steps: 4 });
    expect(chromaticSpan(note('C'), note('E')).interval.name).toBe('major third');
    expect(chromaticSpan(note('F', 1), note('B', -1))).toMatchObject({ letters: ['F', 'G', 'A', 'B'], steps: 4 });
    expect(chromaticSpan(note('F', 1), note('B', -1)).interval.name).toBe('diminished fourth');
    expect(chromaticSpan(note('B'), note('C'))).toMatchObject({ letters: ['B', 'C'], steps: 1 });
    expect(chromaticSpan(note('C'), note('C'))).toMatchObject({ letters: ['C'], steps: 0 });
  });

  it('counts below 0 when the top note sounds lower', () => {
    const span = chromaticSpan(note('C', 1), note('C'));
    expect(span.steps).toBe(-1);
    expect(span.interval.name).toBe('diminished unison');
  });

  it('reads one sharp or flat at most from the address', () => {
    expect(chromaticNotesFromParams(new URLSearchParams('notes=Fbb,Bx'))).toEqual([note('F', -1), note('B', 1)]);
    expect(chromaticNotesFromParams(new URLSearchParams())).toEqual([note('C'), note('E')]);
  });
});
