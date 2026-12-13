/**
 * Diatonic interval names: the interval between two natural notes, and how
 * many steps it takes, counted two ways: by the seven natural notes
 * (diatonic) and by all twelve chromatic notes (the naturals and the five
 * sharps between them).
 */

import { fifthsNotes, type FifthsNote } from '../sharps/model';
import { fifthsFromF, intervalBetween, parseNote, type Interval } from '../intervalNames/model';

/** The twelve chromatic notes, by their places in the fifths from F: the naturals (0–6), then the sharps (7–11). */
export const CHROMATIC = fifthsNotes(Array.from({ length: 12 }, (_, i) => i));

export const isNatural = (note: FifthsNote) => note.fifths < 7;

/** A chromatic note, at a place counted from the first note: its cents may run past 1200. */
export type Place = { note: FifthsNote; cents: number };

export type Span = {
  interval: Interval;

  /** The chromatic notes from the first note up to the second, both included, in order. */
  chromatic: Place[];

  /** The natural notes among them. */
  diatonic: Place[];
};

/** Well under any gap between notes, to absorb rounding in the cents. */
const TOLERANCE = 0.5;

/** From one natural note up to another (by letter), every note on the way. */
export function spanBetween(first: string, second: string): Span {
  const interval = intervalBetween({ letter: first, accidentals: 0 }, { letter: second, accidentals: 0 });
  const start = noteFor(first).cents;
  const end = start + interval.cents;

  const chromatic = CHROMATIC.flatMap((note) => [note.cents, note.cents + 1200].map((cents) => ({ note, cents })))
    .filter((place) => place.cents > start - TOLERANCE && place.cents < end + TOLERANCE)
    .sort((a, b) => a.cents - b.cents);

  return { interval, chromatic, diatonic: chromatic.filter((place) => isNatural(place.note)) };
}

/** A natural note on the circle, by its letter. */
export function noteFor(letter: string): FifthsNote {
  return CHROMATIC[fifthsFromF({ letter, accidentals: 0 })];
}

/** The two letters from `?notes=C,E`, ignoring any sharps or flats; C and E by default. */
export function lettersFromParams(params: URLSearchParams): [string, string] {
  const [first, second] = (params.get('notes') ?? '').split(',').map((text) => parseNote(text)?.letter);
  return [first ?? 'C', second ?? 'E'];
}

/** The chromatic notes in order of pitch from α (F), as the circle goes round. */
export const CHROMATIC_BY_PITCH = [...CHROMATIC].sort((a, b) => a.cents - b.cents);

/**
 * A place on the circle, in chromatic steps from α in order of pitch, as cents: whole numbers
 * are the notes (12 and on, an octave up), and the places between them are in proportion.
 */
export function centsAtStep(step: number): number {
  const centsOf = (whole: number) => CHROMATIC_BY_PITCH[((whole % 12) + 12) % 12].cents + 1200 * Math.floor(whole / 12);
  const whole = Math.floor(step);
  return centsOf(whole) + (centsOf(whole + 1) - centsOf(whole)) * (step - whole);
}

/** Whether one of the two notes moved one letter (round from G to A, too), and the other stayed. */
export function isOneLetterApart(before: [string, string], after: [string, string]): boolean {
  const moves = before.map((letter, index) => {
    const by = (LETTERS_ORDER.indexOf(after[index]) - LETTERS_ORDER.indexOf(letter) + 7) % 7;
    return by === 0 ? 0 : by === 1 || by === 6 ? 1 : 2;
  });
  return moves[0] + moves[1] === 1;
}

const LETTERS_ORDER = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
