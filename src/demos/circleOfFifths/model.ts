/**
 * The circle of fifths' configuration and geometry, separate from its UI.
 *
 * The scale's notes in the order the fifths stack (α, β, γ, …), evenly
 * around a circle, each labeled with how far above the one before it is.
 * Every step is a perfect fifth, 702 cents, except the one that closes the
 * circle, from the last note back to α.
 *
 *   ?size=7   how many notes, from α (default 7, the diatonic scale)
 */

import { colorForCents, type PitchColor } from '../../music/colors';
import { CENTS_PER_OCTAVE } from '../../music/pitch';
import { pythagoreanPitchClasses } from '../../music/pitchClasses';

export type FifthsNote = { id: string; label: string; cents: number; color: PitchColor };

/** One step around the circle: from a note to the next, and how far above it the next is, within an octave. */
export type FifthsStep = { from: FifthsNote; to: FifthsNote; cents: number };

export const DEFAULT_SIZE = 7;

export function sizeFromParams(params: URLSearchParams): number {
  const size = Number(params.get('size'));
  return Number.isInteger(size) && size >= 2 && size <= 24 ? size : DEFAULT_SIZE;
}

export function fifthsNotes(size: number): FifthsNote[] {
  return pythagoreanPitchClasses(size).map((pitchClass) => ({
    id: pitchClass.id,
    label: pitchClass.name,
    cents: pitchClass.cents,
    color: colorForCents(pitchClass.cents),
  }));
}

/** Each note to the next around the circle, the last back to the first. */
export function fifthsSteps(notes: FifthsNote[]): FifthsStep[] {
  return notes.map((from, index) => {
    const to = notes[(index + 1) % notes.length];
    const cents = (to.cents - from.cents + CENTS_PER_OCTAVE) % CENTS_PER_OCTAVE || CENTS_PER_OCTAVE;
    return { from, to, cents };
  });
}

/** A perfect fifth, in cents, to tell the step that isn't one. */
export const FIFTH_CENTS = 701.955;
