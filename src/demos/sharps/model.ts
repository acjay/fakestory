/**
 * Naming the notes past the seven diatonic ones, as the fifths keep adding
 * them. Each new note's letter is four letters on from the last one's (a
 * fifth spans five letters, counting both ends), so the letters go round
 * F C G D A E B again and again. Each time round, the notes land a little
 * higher than the letter's plain note, so each time round adds a sharp:
 * F♯ is the eighth note, F𝄪 (double sharp) the fifteenth, F♯𝄪 (triple
 * sharp) the twenty-second.
 *
 * Going the other way, fifths down from α (F), each letter is four back,
 * B E A D G C F, and each time round adds a flat: β⁻ is B♭.
 *
 * Three demos step through this: adding the sharps (from the seven notes to
 * twelve), the sharps beyond twelve notes (to twenty-two), and adding the
 * flats (from the seven notes to twelve, the other way).
 */

import { colorForCents } from '../../music/colors';
import { pythagoreanPitchClass } from '../../music/pitchClasses';
import type { CircleNote } from '../views/OctaveCircle';

/** The letters in the order the fifths reach them, from α. */
export const LETTERS_BY_FIFTHS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];

/**
 * The signs for a number of sharps (positive) or flats (negative): ♯, 𝄪
 * (double sharp), ♯𝄪 (triple), 𝄪𝄪 (quadruple), …; ♭, 𝄫 (double flat),
 * ♭𝄫 (triple), …; none for 0.
 */
export function accidentalSigns(count: number): string {
  const [single, double] = count >= 0 ? ['♯', '𝄪'] : ['♭', '𝄫'];
  const size = Math.abs(count);
  return (size % 2 === 1 ? single : '') + double.repeat(Math.floor(size / 2));
}

/**
 * The name of the note `fifths` fifths from α, up or (negative) down: e.g.
 * "F" for 0, "F♯" for 7, "F𝄪" for 14, "B♭" for -1. Each time round the seven
 * letters adds a sharp going up, or a flat going down.
 */
export function letterName(fifths: number): string {
  const count = LETTERS_BY_FIFTHS.length;
  const letter = LETTERS_BY_FIFTHS[((fifths % count) + count) % count];
  return letter + accidentalSigns(Math.floor(fifths / count));
}

/** A note on the circle, with its place in the stack of fifths (negative going down from α). */
export type FifthsNote = CircleNote & { fifths: number };

/** The notes these many fifths from α, in this order, ready for the octave circle. */
export function fifthsNotes(places: number[]): FifthsNote[] {
  return places.map((fifths) => {
    const pitchClass = pythagoreanPitchClass(fifths);
    return {
      id: pitchClass.id,
      label: pitchClass.name,
      cents: pitchClass.cents,
      color: colorForCents(pitchClass.cents),
      fifths,
    };
  });
}

/** α to η: the seven diatonic notes, in the order the fifths add them. */
const DIATONIC = [0, 1, 2, 3, 4, 5, 6];

/** Every note up to this many fifths up from α. */
const upTo = (count: number) => Array.from({ length: count }, (_, i) => i);

/**
 * A step-through: the notes, in the order they're added; how many are on the
 * circle at each step, and how many of them are named (all of them, unless
 * given); and what each step says.
 */
export type FifthsPlan = { notes: FifthsNote[]; counts: number[]; named?: number[]; captions: string[] };

export const ADDING_SHARPS: FifthsPlan = {
  notes: fifthsNotes(upTo(12)),
  counts: [7, 8, 12],
  captions: [
    'Our seven diatonic notes, with their letter names',
    'Add 702 cents to B to get θ. Its letter is four on from B, F, but it’s 114 cents above F, so it’s F sharp: F♯',
    'Four more fifths, each four letters on and sharp: C♯, G♯, D♯ and A♯',
  ],
};

export const SHARPS_BEYOND_12: FifthsPlan = {
  notes: fifthsNotes(upTo(22)),
  counts: [12, 14, 15, 21, 22],
  captions: [
    'Our 12 chromatic notes',
    'Two more fifths: four letters on from A♯ is E, so E♯, then B♯, each just 24 cents above F and C',
    'The next is four letters on from B♯, F again, but now two sharps above F: F double sharp, F𝄪',
    'The rest of the double sharps: C𝄪, G𝄪, D𝄪, A𝄪, E𝄪 and B𝄪',
    'And round once more: F triple sharp, F♯𝄪',
  ],
};

export const ADDING_FLATS: FifthsPlan = {
  notes: fifthsNotes([...DIATONIC, -1, -2, -3, -4, -5]),
  counts: [7, 8, 8, 12],
  named: [7, 7, 8, 12],
  captions: [
    'Our seven diatonic notes, with their letter names',
    'Now the other way: subtract 702 cents from F, a fifth down, for a new note we’ll call β⁻',
    'Its letter is four back from F, B, but it’s 114 cents below B, so it’s B flat: B♭',
    'Four more fifths down, each four letters back and flat: E♭, A♭, D♭ and G♭',
  ],
};

/**
 * Which note a note grows from (by its place in the plan's notes): the one a
 * fifth below it, going up from α, or above it, going down.
 */
export function sourceIn(notes: FifthsNote[], index: number): { index: number; direction: 1 | -1 } {
  const { fifths } = notes[index];
  const direction = fifths < 0 ? -1 : 1;
  return { index: notes.findIndex((note) => note.fifths === fifths - direction), direction };
}

/** The plan's captions, from `?captions=…|…` (`|` between steps), keeping its own for any left out. */
export function captionsFromParams(params: URLSearchParams, plan: FifthsPlan): string[] {
  const given = params.get('captions')?.split('|');
  return plan.captions.map((caption, index) => given?.[index]?.trim() || caption);
}
