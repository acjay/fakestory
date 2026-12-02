/**
 * The "change in perspective" demo's model: our diatonic scale from α, seen
 * two ways. First as the story built it: Greek-letter notes at their places
 * in cents, each gap measured. Then as steps: the notes numbered 1 to 8 in
 * order, each gap just a whole step or a half step.
 */

import { colorForCents, type PitchColor } from '../../music/colors';
import { pythagoreanPitchClasses } from '../../music/pitchClasses';

export type ScaleNote = {
  /** Its name in the first view, e.g. "γ1", and its number in the second, e.g. "2". */
  name: string;
  number: string;

  /** Cents above α1. */
  cents: number;
  color: PitchColor;
};

/** The diatonic scale from α1 up to α2, in order of pitch. */
export const SCALE: ScaleNote[] = [
  ...pythagoreanPitchClasses(7)
    .sort((a, b) => a.cents - b.cents)
    .map((pitchClass) => ({ name: `${pitchClass.name}1`, cents: pitchClass.cents })),
  { name: 'α2', cents: 1200 },
].map((note, index) => ({ ...note, number: String(index + 1), color: colorForCents(note.cents % 1200) }));

/** Gaps bigger than this are whole steps; the rest, half steps. Ours are 204 and 90 cents. */
const HALF_STEP_LIMIT = 150;

/** Each gap in cents, e.g. "+204¢". */
export function centsGaps(scale: ScaleNote[] = SCALE): string[] {
  return scale.slice(1).map((note, index) => `+${Math.round(note.cents - scale[index].cents)}¢`);
}

/** Each gap as a step, on two lines to save width: "Whole\nstep" or "Half\nstep". */
export function stepGaps(scale: ScaleNote[] = SCALE): string[] {
  return scale
    .slice(1)
    .map((note, index) => (note.cents - scale[index].cents > HALF_STEP_LIMIT ? 'Whole\nstep' : 'Half\nstep'));
}

/** What each step says, unless the URL gives its own (`captions=first|second`). */
export const DEFAULT_CAPTIONS = [
  'Our diatonic scale from α, each gap measured in cents',
  'The same scale as steps: its notes numbered 1 to 8, each gap a whole step or a half step',
];

export function captionsFromParams(params: URLSearchParams): string[] {
  const given = params.get('captions')?.split('|');
  return DEFAULT_CAPTIONS.map((caption, index) => given?.[index]?.trim() || caption);
}
