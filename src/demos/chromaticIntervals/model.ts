/**
 * Interval names in the chromatic scale: the interval between two notes,
 * each a letter with a flat, natural or sharp, among the twelve notes of the
 * chromatic scale. With twelve notes, a flat is the same note as the sharp
 * below it (G♭ is F♯'s place, θ), so a note's place on the circle comes
 * from its letter's natural note, one step up for a sharp or down for a
 * flat. The interval's name still comes from the spelling: F♯ up to B♭ is a
 * diminished fourth, though B♭ is A♯'s place.
 */

import { CHROMATIC, CHROMATIC_BY_PITCH } from '../diatonicIntervals/model';
import type { FifthsNote } from '../sharps/model';
import {
  fifthsFromF,
  intervalBetween,
  LETTERS,
  notesFromParams,
  type Interval,
  type SpelledNote,
} from '../intervalNames/model';

const mod = (value: number, by: number) => ((value % by) + by) % by;

/** A natural note's step in the chromatic scale, counted up from F (0) in order of pitch. */
function naturalStep(letter: string): number {
  return CHROMATIC_BY_PITCH.indexOf(CHROMATIC[fifthsFromF({ letter, accidentals: 0 })]);
}

/** A note's step in the chromatic scale, from F (0) up to E (11): a sharp one up, a flat one down. */
export function stepOf(note: SpelledNote): number {
  return mod(naturalStep(note.letter) + note.accidentals, 12);
}

/** The note on the circle at a step (any whole number; 12 is F again). */
export function noteAtStep(step: number): FifthsNote {
  return CHROMATIC_BY_PITCH[mod(step, 12)];
}

export type ChromaticSpan = {
  interval: Interval;

  /** The letters from the bottom note's up to the top note's, both included: the interval's number. */
  letters: string[];

  /**
   * The chromatic steps from the bottom note up to the top one: the letters' natural notes' steps,
   * plus the top note's sharp or flat, less the bottom note's. Below 0 when the top note sounds
   * lower (C♯ up to C, a diminished unison).
   */
  steps: number;
};

/** From one note up to another: the interval's name, the letters it spans and its chromatic steps. */
export function chromaticSpan(bottom: SpelledNote, top: SpelledNote): ChromaticSpan {
  const from = LETTERS.indexOf(bottom.letter);
  const letterSteps = mod(LETTERS.indexOf(top.letter) - from, 7);
  const letters = Array.from({ length: letterSteps + 1 }, (_, k) => LETTERS[(from + k) % 7]);
  const naturalSteps = mod(naturalStep(top.letter) - naturalStep(bottom.letter), 12);
  return {
    interval: intervalBetween(bottom, top),
    letters,
    steps: naturalSteps + top.accidentals - bottom.accidentals,
  };
}

/** The two notes from `?notes=F#,Bb`, with one sharp or flat at most (more counts as one); C and E by default. */
export function chromaticNotesFromParams(params: URLSearchParams): [SpelledNote, SpelledNote] {
  return notesFromParams(params).map((note) => ({ ...note, accidentals: Math.sign(note.accidentals) })) as [
    SpelledNote,
    SpelledNote,
  ];
}
