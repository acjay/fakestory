/**
 * The "change in perspective" demo's model: how we get from one note to a
 * diatonic scale of whole and half steps. Start with α1. Add the diatonic
 * scale's other six notes, Pythagorean-tuned, and α2 above them, each gap
 * measured in cents. Add the chromatic scale's five more, in gray. Then see
 * the diatonic scale as steps: its notes numbered 1 to 8, each gap a whole
 * step or a half step, and the gray notes left as nameless placeholders.
 */

import { colorForCents, type PitchColor } from '../../music/colors';
import { formatDistance, type PitchUnits } from '../../music/pitchDistances';
import { pythagoreanPitchClasses } from '../../music/pitchClasses';

export type ScaleNote = {
  /** Its name, e.g. "γ1", and its number in the diatonic scale as steps, e.g. "2". */
  name: string;
  number: string;

  /** Cents above α1. */
  cents: number;
  color: PitchColor;

  /** How many fifths above α it is, folded into an octave: β is 1, γ 2, and so on; α2 is 0. */
  fifths: number;
};

/** A note in octave 1, from its pitch class. */
const inOctaveOne = ({ name, cents, index }: { name: string; cents: number; index: number }) => ({
  name: `${name}1`,
  cents,
  fifths: index,
});

/** The diatonic scale from α1 up to α2, in order of pitch. */
export const SCALE: ScaleNote[] = [
  ...pythagoreanPitchClasses(7)
    .sort((a, b) => a.cents - b.cents)
    .map(inOctaveOne),
  { name: 'α2', cents: 1200, fifths: 0 },
].map((note, index) => ({ ...note, number: String(index + 1), color: colorForCents(note.cents % 1200) }));

/** The chromatic scale's five other notes, the next five fifths (θ to μ), in order of pitch. */
export const CHROMATIC_EXTRAS: ScaleNote[] = pythagoreanPitchClasses(12)
  .slice(7)
  .sort((a, b) => a.cents - b.cents)
  .map(inOctaveOne)
  .map((note) => ({ ...note, number: '', color: colorForCents(note.cents) }));

/** Every note the demo ever shows, in order of pitch. */
export const ALL_NOTES: ScaleNote[] = [...SCALE, ...CHROMATIC_EXTRAS].sort((a, b) => a.cents - b.cents);

/** The four steps: the notes each one shows, and how. */
export type Stage = {
  /** The notes on the line, in order of pitch. */
  notes: ScaleNote[];

  /** The notes new in this step, which appear one after another, in this order. */
  added: ScaleNote[];

  /** The chromatic notes are drawn in gray. */
  showsChromatic: boolean;

  /** The diatonic scale as steps: numbered notes, whole and half steps, no line. */
  asSteps: boolean;
};

export const STAGES: Stage[] = [
  { notes: [SCALE[0]], added: [], showsChromatic: false, asSteps: false },
  { notes: SCALE, added: [SCALE.at(-1)!, ...byFifths(SCALE.slice(1, -1))], showsChromatic: false, asSteps: false },
  { notes: ALL_NOTES, added: byFifths(CHROMATIC_EXTRAS), showsChromatic: true, asSteps: false },
  { notes: ALL_NOTES, added: [], showsChromatic: true, asSteps: true },
];

/** Notes in the order the story generates them: a fifth at a time, β, γ, δ and on. */
function byFifths(notes: ScaleNote[]): ScaleNote[] {
  return [...notes].sort((a, b) => a.fifths - b.fifths);
}

/** Gaps bigger than this are whole steps; the rest, half steps. Ours are 204 and 90 cents. */
const HALF_STEP_LIMIT = 150;

/** Each gap in the diatonic scale by its size, e.g. "+204¢" or "+0.170 oct". */
export function centsGaps(scale: ScaleNote[] = SCALE, units: PitchUnits = 'cents'): string[] {
  return scale.slice(1).map((note, index) => formatDistance(note.cents - scale[index].cents, units, { signed: true }));
}

/** Each gap in the diatonic scale as a step, on two lines to save width: "Whole\nstep" or "Half\nstep". */
export function stepGaps(scale: ScaleNote[] = SCALE): string[] {
  return scale
    .slice(1)
    .map((note, index) => (note.cents - scale[index].cents > HALF_STEP_LIMIT ? 'Whole\nstep' : 'Half\nstep'));
}

/** What each step says, unless the URL gives its own (`captions=first|second|third|fourth`). */
export const defaultCaptions = (units: PitchUnits = 'cents') => [
  'Start with our base note, α1',
  `Add six notes to make our diatonic scale, Pythagorean-tuned, up to α2: each gap measured in ${units}`,
  'Add five more to make our chromatic scale',
  'Now the diatonic scale as steps: its notes numbered 1 to 8, each gap a whole step or a half step, the other notes nameless placeholders',
];

export function captionsFromParams(params: URLSearchParams, units: PitchUnits = 'cents'): string[] {
  const given = params.get('captions')?.split('|');
  return defaultCaptions(units).map((caption, index) => given?.[index]?.trim() || caption);
}
