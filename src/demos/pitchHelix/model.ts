/**
 * The pitch helix: a scale's notes wound up a helix, one turn per octave, so
 * each note sits at its place on the octave circle and one octave higher
 * than the turn below. Every note of a pitch class lines up in one column.
 *
 * The view looks at it from the side, a little from above, with one note at
 * the front and center. Stepping up or down turns the helix and lowers (or
 * raises) it in one motion, until the next note is there: both follow from
 * one number, the cents at the front (`viewCents`), so they can't drift apart.
 */

import { colorForCents, type PitchColor } from '../../music/colors';
import { CENTS_PER_OCTAVE, ratioToCents } from '../../music/pitch';
import { pythagoreanPitchClasses } from '../../music/pitchClasses';
import { note, noteFrequency, noteLabel, parseNote, type Note } from '../../music/notes';

/** Scales the helix can show: α, β and γ alone, the pentatonic (default), diatonic and chromatic. */
const SIZES = [3, 5, 7, 12];
const DEFAULT_SIZE = 5;

/** The limits of hearing, roughly: no note outside them. */
export const LOWEST_HERTZ = 20;
export const HIGHEST_HERTZ = 20000;

export type HelixNote = {
  id: string;

  /** E.g. "γ1". */
  label: string;

  /** Cents above the base tone (α1): its height on the helix, and, folded, its angle. */
  cents: number;
  hertz: number;
  color: PitchColor;

  /** The pitch class's name, e.g. "γ": the column it's in. */
  pitchClass: string;
};

/** How many notes per octave, from `?size=7`: 3, 5, 7 or 12. Anything else gives 5. */
export function sizeFromParams(params: URLSearchParams): number {
  const size = Number(params.get('size'));
  return SIZES.includes(size) ? size : DEFAULT_SIZE;
}

/**
 * The scale's notes in every octave the ear can hear, from the lowest to the
 * highest: each pitch class a fifth above the last (α, β, γ…), in order of
 * pitch, in the octaves whose notes fall between the limits of hearing.
 */
export function helixNotes(size: number, baseFrequency: number): HelixNote[] {
  const pitchClasses = pythagoreanPitchClasses(size);

  // Enough octaves either side of the base to reach both limits, whatever it is.
  const lowestOctave = Math.floor(Math.log2(LOWEST_HERTZ / baseFrequency)) + 1;
  const highestOctave = Math.ceil(Math.log2(HIGHEST_HERTZ / baseFrequency)) + 1;

  const notes: HelixNote[] = [];
  for (let octave = lowestOctave; octave <= highestOctave; octave++) {
    for (const pitchClass of pitchClasses) {
      const each = note(pitchClass, octave);
      const hertz = noteFrequency(each, baseFrequency);
      if (hertz >= LOWEST_HERTZ && hertz <= HIGHEST_HERTZ) {
        notes.push(describe(each, hertz, baseFrequency));
      }
    }
  }

  return notes.sort((a, b) => a.cents - b.cents);
}

function describe(each: Note, hertz: number, baseFrequency: number): HelixNote {
  const cents = ratioToCents(hertz / baseFrequency);
  return {
    id: noteLabel(each),
    label: noteLabel(each),
    cents,
    hertz,
    color: colorForCents(cents),
    pitchClass: each.pitchClass.name,
  };
}

/**
 * Which note starts at the front, from `?start=γ2`, as its index among the
 * notes. A note that isn't in the scale, or out of hearing, gives α1 (or the
 * nearest note to it, if the base tone puts α1 out of hearing too).
 */
export function startIndexFromParams(params: URLSearchParams, notes: HelixNote[]): number {
  const asked = parseNote(params.get('start')?.trim() ?? '');
  const index = asked ? notes.findIndex((each) => each.label === noteLabel(asked)) : -1;
  return index === -1 ? nearestIndex(notes, 0) : index;
}

/** The note nearest some cents above the base, e.g. to keep the place when the base tone changes. */
export function nearestIndex(notes: HelixNote[], cents: number): number {
  let best = 0;
  notes.forEach((each, index) => {
    if (Math.abs(each.cents - cents) < Math.abs(notes[best].cents - cents)) {
      best = index;
    }
  });
  return best;
}

// ---------------------------------------------------------------------------
// Where things are drawn
// ---------------------------------------------------------------------------

/** The helix's radius, and how tall one turn (an octave) is, in the view's units. */
export const RADIUS = 120;
export const OCTAVE_HEIGHT = 150;

/** How far the view looks down on the helix: enough to see its turns as ellipses. */
const TILT = (20 * Math.PI) / 180;

/** How far the eye is from the front note: near enough that the back of the helix looks smaller. */
export const EYE_DISTANCE = 3.5 * RADIUS;

/** How far up and down from the front note the view reaches, in octaves, fading out past the first. */
export const REACH = 1.35;

export type Placed = {
  /** Across the view from its middle, and up it from the front note (y grows downward, as in SVG). */
  x: number;
  y: number;

  /** How far to the front: 1 at the very front, -1 at the very back. */
  depth: number;

  /** How much bigger or smaller things there look than at the front note, by perspective. */
  scale: number;
};

/**
 * Where a pitch is drawn, with `viewCents` at the front: around the helix by
 * its place in the octave (clockwise as seen from above, as on the octave
 * circle, so going up turns to the viewer's left), and up it by its height.
 * The view is in perspective, from an eye a little above the front note
 * looking down at it, so the back of the helix looks smaller and higher; the
 * front note is at (0, 0), at its own size.
 *
 * `heightCents` puts the point at another height on the same column, e.g. to
 * end a pitch class's column at the edge of the view.
 */
export function place(cents: number, viewCents: number, heightCents = cents): Placed {
  // Where it is in the helix's own space: across, up and toward the viewer, from the front note.
  const turn = ((cents - viewCents) / CENTS_PER_OCTAVE) * 2 * Math.PI;
  const depth = Math.cos(turn);
  const across = -RADIUS * Math.sin(turn);
  const up = ((heightCents - viewCents) / CENTS_PER_OCTAVE) * OCTAVE_HEIGHT;
  const toward = (depth - 1) * RADIUS;

  // Seen from the eye, tilted to look down, then nearer things drawn bigger.
  const upInView = up * Math.cos(TILT) - toward * Math.sin(TILT);
  const towardInView = toward * Math.cos(TILT) + up * Math.sin(TILT);
  const scale = EYE_DISTANCE / (EYE_DISTANCE - towardInView);

  return { x: across * scale, y: -upInView * scale, depth, scale };
}

/** How the turn from one note to the next eases in and out, from 0 to 1. */
export function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}
