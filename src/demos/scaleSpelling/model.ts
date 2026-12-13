/**
 * Spelling the diatonic scale from any of the 12 chromatic notes.
 *
 * The 12 notes are the fifths from α (F) up to A♯: F C G D A E B, then the
 * sharps F♯ C♯ G♯ D♯ A♯. Our diatonic scale from a note is the seven fifths
 * from it, so each letter comes up once: from F, F C G D A E B; from C♯,
 * C♯ G♯ D♯ A♯ E♯ B♯ F𝄪. Past A♯, the fifths leave the 12 notes, and their
 * names (E♯, B♯, F𝄪, …) are for notes we don't have. What's played is the
 * chromatic note 12 fifths back, which the name stands in for: E♯ uses F,
 * F𝄪 uses G. That's where naming and what's played part ways.
 */

import { CENTS_PER_OCTAVE } from '../../music/pitch';
import { fifthsNotes, LETTERS_BY_FIFTHS, letterName, type FifthsNote } from '../sharps/model';

/** The 12 chromatic notes, fifths 0 (F) to 11 (A♯). */
export const CHROMATIC: FifthsNote[] = fifthsNotes(Array.from({ length: 12 }, (_, fifths) => fifths));

/** The same, in order of pitch from F. */
export const CHROMATIC_BY_PITCH: FifthsNote[] = [...CHROMATIC].sort((a, b) => a.cents - b.cents);

/** A note of the scale: its name, and the chromatic note that's played for it. */
export type SpelledNote = {
  /** The name it gets in the scale, e.g. "E♯". */
  name: string;
  /** The name's place in the stack of fifths from F: 0 for F, 12 for E♯, 14 for F𝄪. */
  fifths: number;
  /** The chromatic note played for it, e.g. F for E♯; the same note when it's one of the 12. */
  played: FifthsNote;
  /** Whether the name is for a note beyond the 12, so the played note only stands in for it. */
  standsIn: boolean;
};

/**
 * The diatonic scale from a chromatic note (0 for F to 11 for A♯), spelled,
 * in order of pitch going up from it.
 */
export function spelledScale(start: number): SpelledNote[] {
  const notes = Array.from({ length: 7 }, (_, step) => {
    const fifths = start + step;
    return { name: letterName(fifths), fifths, played: CHROMATIC[fifths % 12], standsIn: fifths >= 12 };
  });

  // Going up from the start: each note's distance above it, round the octave.
  const startCents = CHROMATIC[start].cents;
  const above = (note: SpelledNote) =>
    (((note.played.cents - startCents) % CENTS_PER_OCTAVE) + CENTS_PER_OCTAVE) % CENTS_PER_OCTAVE;
  return notes.sort((a, b) => above(a) - above(b));
}

/** `?start=C#` (or C♯) picks the scale's first note; F otherwise. */
export function startFromParams(params: URLSearchParams): number {
  const wanted = params.get('start')?.trim().replace('#', '♯');
  const found = CHROMATIC.findIndex((note) => letterName(note.fifths) === wanted);
  return found >= 0 ? found : 0;
}

/** A note of the scale as the treble staff writes it. */
export type StaffNote = {
  /** Its letter, e.g. "E" for E♯. */
  letter: string;
  /** Its sharps: 1 for ♯, 2 for 𝄪. */
  sharps: number;
  /** Its height on the staff, in steps up from the bottom line (E4): 0 on that line, 1 in the space above, 8 on the top line. */
  step: number;
};

const LETTERS_UP = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/**
 * The scale on a treble staff, in a natural key signature, each note with its own sharps.
 * Starting from F, the first note goes between F4 and E5, so a scale that's played higher
 * is written higher; each note after it is the next letter up.
 */
export function staffNotes(scale: SpelledNote[]): StaffNote[] {
  const letterOf = (note: SpelledNote) => LETTERS_BY_FIFTHS[note.fifths % LETTERS_BY_FIFTHS.length];
  const first = LETTERS_UP.indexOf(letterOf(scale[0]));

  // Steps up from E4: C4 is −2, F4 is 1. Letters C to E start in octave 5, a step past B4.
  const firstStep = first - 2 + (first < LETTERS_UP.indexOf('F') ? 7 : 0);
  return scale.map((note, index) => ({
    letter: letterOf(note),
    sharps: Math.floor(note.fifths / LETTERS_BY_FIFTHS.length),
    step: firstStep + index,
  }));
}
