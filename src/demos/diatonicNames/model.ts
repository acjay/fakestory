/**
 * How the diatonic notes get their letter names, in four steps:
 *
 * 1. α, the base note, alone.
 * 2. The six notes after it, each a fifth above the last (folded into the
 *    octave), which together make the diatonic scale.
 * 3. A hypothetical naming scheme: the letters A to G, in order of pitch,
 *    starting from α.
 * 4. The real naming scheme: A is ε, so the letters each move two notes up,
 *    and α is F.
 */

import { CENTS_PER_OCTAVE } from '../../music/pitch';
import { circleNotes } from '../scaleGenerator/model';
import type { CircleNote } from '../views/OctaveCircle';

export const STEP_COUNT = 4;

/** The step that adds the six notes, the one that names them hypothetically, and the real one. */
export const GROW_STEP = 1;
export const HYPOTHETICAL_STEP = 2;
export const REAL_STEP = 3;

/** The letter names, in order. */
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

/** The diatonic scale's notes, in the order the fifths add them: α, β, γ, … η. */
export const NOTES: CircleNote[] = circleNotes(7);

/** Its notes in order of pitch from α: α γ ε η β δ ζ. */
export const BY_PITCH = [...NOTES].sort((a, b) => a.cents - b.cents);

/** The note our real scheme names A: ε, the fifth note the fifths add. */
export const REAL_A = 'ε';

/**
 * Where each letter sits in a naming scheme: the note it names, by pitch
 * from the scheme's A. The hypothetical scheme starts at α; the real one at ε.
 */
export function namedNotes(aNote: string): { letter: string; note: CircleNote }[] {
  const start = BY_PITCH.findIndex((note) => note.label === aNote);
  return LETTERS.map((letter, i) => ({ letter, note: BY_PITCH[(start + i) % BY_PITCH.length] }));
}

/**
 * Each letter's place on the circle, in cents, `progress` of the way (0 to 1)
 * from its note in the hypothetical scheme to its note in the real one,
 * always clockwise (up in pitch), so they all float the same way round.
 */
export function letterPlaces(progress: number): { letter: string; cents: number }[] {
  const real = namedNotes(REAL_A);
  return namedNotes(BY_PITCH[0].label).map(({ letter, note }, i) => {
    const from = note.cents;
    const target = real[i].note.cents;
    const to = target < from ? target + CENTS_PER_OCTAVE : target;
    return { letter, cents: from + (to - from) * progress };
  });
}

const DEFAULT_CAPTIONS = [
  'Start with α, our base note',
  'Add the next six notes, each 702 cents above the last, for the diatonic scale',
  'A hypothetical naming scheme: name the notes A to G in order of pitch, starting with α',
  'The real naming scheme: A is ε, so every letter moves up two notes, and α is F',
];

/** The step captions, from `?captions=…|…` (`|` between steps), keeping the defaults for any left out. */
export function captionsFromParams(params: URLSearchParams): string[] {
  const given = params.get('captions')?.split('|');
  return DEFAULT_CAPTIONS.map((caption, index) => given?.[index]?.trim() || caption);
}
