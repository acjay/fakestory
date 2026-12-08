/**
 * Naming the notes past the seven diatonic ones, as the fifths keep adding
 * them. Each new note's letter is four letters on from the last one's (a
 * fifth spans five letters, counting both ends), so the letters go round
 * F C G D A E B again and again. Each time round, the notes land a little
 * higher than the letter's plain note, so each time round adds a sharp:
 * F♯ is the eighth note, F𝄪 (double sharp) the fifteenth, F♯𝄪 (triple
 * sharp) the twenty-second.
 *
 * Two demos step through this: adding the sharps (from the seven notes to
 * twelve), and the sharps beyond twelve notes (to twenty-two).
 */

import { circleNotes } from '../scaleGenerator/model';
import type { CircleNote } from '../views/OctaveCircle';

/** The letters in the order the fifths reach them, from α. */
const LETTERS_BY_FIFTHS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];

/** The signs for each time round: none, sharp, double sharp, triple sharp. */
const SHARPS = ['', '♯', '𝄪', '♯𝄪'];

/** The most notes either demo shows. */
export const MAX_NOTES = 22;

/** The notes, in the order the fifths add them: α (F), β (C), … */
export const NOTES: CircleNote[] = circleNotes(MAX_NOTES);

/** The name of the note the fifths add `index`th, from α at 0: e.g. "F" for 0, "F♯" for 7, "F𝄪" for 14. */
export function sharpName(index: number): string {
  return LETTERS_BY_FIFTHS[index % LETTERS_BY_FIFTHS.length] + SHARPS[Math.floor(index / LETTERS_BY_FIFTHS.length)];
}

/** A step-through: how many notes each step has on the circle, and what it says. */
export type SharpsPlan = { counts: number[]; captions: string[] };

export const ADDING_SHARPS: SharpsPlan = {
  counts: [7, 8, 12],
  captions: [
    'Our seven diatonic notes, with their letter names',
    'Add 702 cents to B to get θ. Its letter is four on from B, F, but it’s 114 cents above F, so it’s F sharp: F♯',
    'Four more fifths, each four letters on and sharp: C♯, G♯, D♯ and A♯',
  ],
};

export const SHARPS_BEYOND_12: SharpsPlan = {
  counts: [12, 14, 15, 21, 22],
  captions: [
    'Our 12 chromatic notes',
    'Two more fifths: four letters on from A♯ is E, so E♯, then B♯, each just 24 cents above F and C',
    'The next is four letters on from B♯, F again, but now two sharps above F: F double sharp, F𝄪',
    'The rest of the double sharps: C𝄪, G𝄪, D𝄪, A𝄪, E𝄪 and B𝄪',
    'And round once more: F triple sharp, F♯𝄪',
  ],
};

/** The plan's captions, from `?captions=…|…` (`|` between steps), keeping its own for any left out. */
export function captionsFromParams(params: URLSearchParams, plan: SharpsPlan): string[] {
  const given = params.get('captions')?.split('|');
  return plan.captions.map((caption, index) => given?.[index]?.trim() || caption);
}
