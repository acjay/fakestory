/**
 * Notes: a pitch class in a particular octave, like α2 or γ1.
 *
 * Octaves are numbered from the base: octave 1 is the home octave, starting
 * at α1 (the base frequency). α marks each octave boundary, so α0 is an octave
 * below the base and α2 an octave above.
 */

import { DEFAULT_BASE_FREQUENCY, ratioToCents } from './pitch';
import { GREEK_NAMES, pythagoreanPitchClass, type PitchClass } from './pitchClasses';
import { withExamples } from '../regex';

/** The home octave, which contains the base frequency. */
export const HOME_OCTAVE = 1;

export type Note = {
  pitchClass: PitchClass;
  octave: number;
};

export function note(pitchClass: PitchClass, octave = HOME_OCTAVE): Note {
  return { pitchClass, octave };
}

/** E.g. "β1". Views that ignore octaves (like a circle) use `pitchClass.name`. */
export function noteLabel({ pitchClass, octave }: Note): string {
  return `${pitchClass.name}${octave}`;
}

/** The note's ratio to the base frequency, including its octave. */
export function noteRatio({ pitchClass, octave }: Note): number {
  return pitchClass.ratio * 2 ** (octave - HOME_OCTAVE);
}

/** Cents above the base frequency (negative below it). */
export function noteCents(n: Note): number {
  return ratioToCents(noteRatio(n));
}

export function noteFrequency(n: Note, baseFrequency = DEFAULT_BASE_FREQUENCY): number {
  return baseFrequency * noteRatio(n);
}

/**
 * A note's name: its letter, a superscript minus for a pitch class counted
 * down from α (DOWN in pitchClasses.ts), and its octave.
 */
const NOTE_NAME = withExamples(/^(?<letter>\p{Script=Greek})(?<down>⁻?)(?<octave>-?\d+)$/u, {
  matches: {
    γ2: { letter: 'γ', down: '', octave: '2' },
    'β⁻1': { letter: 'β', down: '⁻', octave: '1' },
    'α-1': { letter: 'α', down: '', octave: '-1' },
  },
  rejects: ['γ', 'α 1', 'a1', 'β1x'],
});

/**
 * A note from its name, e.g. "γ2": a Greek letter for the pitch class (its
 * place in the stack of fifths), then the octave. With a superscript minus,
 * e.g. "β⁻1", the stack goes down from α instead (see `pythagoreanPitchClass`).
 * Used by the story's notes and demo URLs. Returns null for anything else.
 */
export function parseNote(name: string): Note | null {
  const match = name.match(NOTE_NAME)?.groups;
  const index = match ? GREEK_NAMES.indexOf(match.letter) : -1;
  if (!match || index === -1) {
    return null;
  }

  return note(pythagoreanPitchClass(match.down ? -index : index), Number(match.octave));
}
