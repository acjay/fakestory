/**
 * From the number line to the octave circle, in three steps, as one curve
 * changing shape: α, β and γ over three octaves, from α0 to α3.
 *
 * 1. The number line: the curve lies flat, low notes on the left.
 * 2. The pitch helix: the line lifts upright, stretches, and winds up into a
 *    helix, one turn per octave, so each note lines up over its octaves.
 * 3. The octave circle: the helix flattens, merging each pitch class's
 *    octaves into one point, and the view turns to look down on it, with α
 *    at the top and the notes going clockwise.
 *
 * Every point on the curve is placed from its cents and a few numbers that
 * say how far along each change it is (`Shape`), so the steps blend into
 * each other at any point in between.
 */

import { colorForCents, type PitchColor } from '../../music/colors';
import { CENTS_PER_OCTAVE } from '../../music/pitch';
import { pythagoreanPitchClasses } from '../../music/pitchClasses';
import { note, noteCents, noteFrequency, noteLabel } from '../../music/notes';

export type MorphNote = {
  id: string;

  /** E.g. "γ1". */
  label: string;

  /** The pitch class's name, e.g. "γ": its label once the octaves merge. */
  pitchClass: string;

  /** Cents above α1. */
  cents: number;
  hertz: number;
  color: PitchColor;
};

/** The curve's ends: α0 and α3, three octaves apart. */
export const LOWEST_CENTS = -CENTS_PER_OCTAVE;
export const HIGHEST_CENTS = 2 * CENTS_PER_OCTAVE;
const MIDDLE_CENTS = (LOWEST_CENTS + HIGHEST_CENTS) / 2;

/** α, β and γ in octaves 0, 1 and 2, then α3: in order of pitch. */
export function morphNotes(baseFrequency: number): MorphNote[] {
  const notes = [0, 1, 2].flatMap((octave) => pythagoreanPitchClasses(3).map((each) => note(each, octave)));
  notes.push(note(pythagoreanPitchClasses(1)[0], 3));

  return notes
    .map((each) => {
      const cents = noteCents(each);
      return {
        id: noteLabel(each),
        label: noteLabel(each),
        pitchClass: each.pitchClass.name,
        cents,
        hertz: noteFrequency(each, baseFrequency),
        color: colorForCents(cents),
      };
    })
    .sort((a, b) => a.cents - b.cents);
}

/** The steps' captions, unless the URL gives its own: `captions=First|Second|Third`. */
const DEFAULT_CAPTIONS = [
  'α, β and γ over three octaves, on the number line',
  'Wind the line up into a helix, one turn per octave: each note lines up with its octaves',
  'Flatten the helix: each note’s octaves merge into one point on the octave circle',
];

export const STEP_COUNT = DEFAULT_CAPTIONS.length;

export function captionsFromParams(params: URLSearchParams): string[] {
  const given = params.get('captions')?.split('|');
  return DEFAULT_CAPTIONS.map((caption, index) => given?.[index]?.trim() || caption);
}

// ---------------------------------------------------------------------------
// The curve's shape
// ---------------------------------------------------------------------------

/** How far along each change the curve is, from 0 (not started) to 1 (done). */
export type Shape = {
  /** From lying flat to standing upright, stretched to the helix's height. */
  lift: number;

  /** From a straight line to a helix, its radius growing; the view tilts to look down on it. */
  wind: number;

  /** From a helix to a circle, its height shrinking; the view turns to look straight down. */
  flatten: number;
};

/**
 * The shape at a point in the steps, from 0 (the number line) through 1 (the
 * helix) to 2 (the octave circle). The line lifts in the first half of the
 * way to the helix and winds in the second, so it's upright before it turns.
 */
export function shapeAt(stage: number): Shape {
  // Straight through each part: the steps between them are eased as a whole (see useEased).
  const part = (from: number, to: number) => Math.min(1, Math.max(0, (stage - from) / (to - from)));
  return { lift: part(0, 0.5), wind: part(0.5, 1), flatten: part(1, 2) };
}

/** The helix's radius, and how tall one turn (an octave) is, in the view's units. */
export const RADIUS = 130;
export const OCTAVE_HEIGHT = 120;

/** How long the number line is, from α0 to α3. */
export const LINE_LENGTH = 540;

/** How much bigger the octave circle is drawn than the helix's turns. */
const CIRCLE_ZOOM = 1.5;

/** How far the view looks down on the helix, and how far the eye is from its middle. */
const TILT = (20 * Math.PI) / 180;
const EYE_DISTANCE = 6 * RADIUS;

export type Placed = {
  /** Across the view from its middle, and down it (as in SVG). */
  x: number;
  y: number;

  /** How near the eye, for drawing the nearest last: bigger is nearer. */
  nearness: number;

  /** How much bigger or smaller it looks than at the helix's middle, by perspective. */
  scale: number;

  /** How far around to the front: 1 at the very front, -1 at the very back, 0 while it's a line. */
  depth: number;

  /** On the far side of the helix, seen through the near side. */
  isBack: boolean;
};

/**
 * Where a pitch is drawn, for a shape, with the helix turned so that
 * `turnedTo` faces the viewer. Around the helix by its place in the octave
 * (clockwise as seen from above, as on the octave circle), and along it by
 * its cents from the middle of the three octaves.
 */
export function place(cents: number, turnedTo: number, { lift, wind, flatten }: Shape): Placed {
  // Along the line, from its middle: lying flat, then lifted upright and stretched to the helix's height.
  const along =
    (cents - MIDDLE_CENTS) * mix(LINE_LENGTH / (HIGHEST_CENTS - LOWEST_CENTS), OCTAVE_HEIGHT / CENTS_PER_OCTAVE, lift);
  const angle = (lift * Math.PI) / 2;

  // Around the helix, from the front, as it winds: nothing while the line is straight.
  const radius = wind * RADIUS;
  const turn = ((cents - turnedTo) / CENTS_PER_OCTAVE) * 2 * Math.PI;

  // Where that is in the helix's own space: across, up and toward the viewer, from its middle.
  const across = along * Math.cos(angle) - radius * Math.sin(turn);
  const up = along * Math.sin(angle) * (1 - flatten);
  const toward = radius * Math.cos(turn);

  // Seen from the eye, tilted to look down (side on for the line, from above for the circle),
  // then nearer things drawn bigger.
  const tilt = mix(wind * TILT, Math.PI / 2, flatten);
  const upInView = up * Math.cos(tilt) - toward * Math.sin(tilt);
  const towardInView = toward * Math.cos(tilt) + up * Math.sin(tilt);
  const scale = EYE_DISTANCE / (EYE_DISTANCE - towardInView);

  // Closer in as it flattens: the circle is shorter than the helix, so it can be bigger.
  const zoom = mix(1, CIRCLE_ZOOM, flatten);

  return {
    x: across * scale * zoom,
    y: -upInView * scale * zoom,
    nearness: towardInView,
    scale,
    depth: wind * Math.cos(turn),
    // Only while it's seen from the side: from above, nothing is behind anything.
    isBack: toward < -0.5 && tilt < Math.PI / 4,
  };
}

/** The turn that puts α at the top of the octave circle, seen from above: α at the back. */
export function circleTurn(near: number): number {
  const alphaAtBack = CENTS_PER_OCTAVE / 2;
  return alphaAtBack + Math.round((near - alphaAtBack) / CENTS_PER_OCTAVE) * CENTS_PER_OCTAVE;
}

function mix(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}
