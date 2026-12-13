/**
 * Naming the interval between two notes, each a letter with any number of
 * sharps or flats, in Pythagorean tuning, as the story builds it.
 *
 * Every such note is a number of fifths from F (α): F 0, C 1, G 2, … B 6,
 * and each sharp adds 7 (F♯ is 7), each flat takes 7 away (B♭ is -1). The
 * interval from one note up to the other follows from how many fifths
 * apart they are, `d`:
 *
 * - Its number (second, third, …) is how many letters it spans: 4·d letters
 *   on, round the seven, as each fifth is four letters on.
 * - Its quality is how far `d` is from the interval's plain version: perfect
 *   for unisons, fourths and fifths, major for the rest; every 7 fifths more
 *   is one more augmented, every 7 fewer one more diminished (the first
 *   step down from major being minor).
 * - Its size is d fifths, less the octaves the letters went round.
 */

import { ratioToCents } from '../../music/pitch';
import { PERFECT_FIFTH } from '../../music/pitchClasses';
import { withExamples } from '../../regex';
import { accidentalSigns, LETTERS_BY_FIFTHS } from '../sharps/model';

/** The letters, A to G, in the order they're chosen. */
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

/** As many sharps or flats as a note can take. */
export const MAX_ACCIDENTALS = 5;

/** A note: a letter, and its sharps (positive) or flats (negative). */
export type SpelledNote = { letter: string; accidentals: number };

export const FIFTH_CENTS = ratioToCents(PERFECT_FIFTH);

/** How many fifths a note is from F: e.g. 1 for C, 7 for F♯, -1 for B♭. */
export function fifthsFromF({ letter, accidentals }: SpelledNote): number {
  return LETTERS_BY_FIFTHS.indexOf(letter) + 7 * accidentals;
}

/** E.g. "F♯", "B𝄫", "C". */
export function spell({ letter, accidentals }: SpelledNote): string {
  return letter + accidentalSigns(accidentals);
}

/** What the sharps or flats are called, for a stepper: "natural", "sharp", "double flat", … */
export function accidentalName(accidentals: number): string {
  if (accidentals === 0) {
    return 'natural';
  }
  return `${multiple(Math.abs(accidentals), '')}${accidentals > 0 ? 'sharp' : 'flat'}`;
}

/** "", "double ", "triple ", "quadruple ", then e.g. "5× ": how many times over. */
function multiple(count: number, single: string): string {
  return [single, single, 'double ', 'triple ', 'quadruple '][count] ?? `${count}× `;
}

const NUMBERS = ['unison', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];

/** For each number (by letters spanned, 0 for a unison), its plain version in fifths, and whether that's perfect or major. */
const PLAIN: { fifths: number; isPerfect: boolean }[] = [
  { fifths: 0, isPerfect: true },
  { fifths: 2, isPerfect: false },
  { fifths: 4, isPerfect: false },
  { fifths: -1, isPerfect: true },
  { fifths: 1, isPerfect: true },
  { fifths: 3, isPerfect: false },
  { fifths: 5, isPerfect: false },
];

export type Interval = {
  /** E.g. "perfect fifth", "minor third", "doubly augmented fourth". */
  name: string;

  /** E.g. "P5", "m3", "AA4", "ddd7". */
  short: string;

  /** Letters spanned, 0 (a unison) to 6 (a seventh). */
  span: number;

  /** Fifths apart, from the lower note to the upper. */
  fifths: number;

  /** Its size in Pythagorean tuning; below 0 for a diminished unison, the second note then a little lower. */
  cents: number;
};

/** The interval from the first note up to the second: the second at the letter at or above the first's. */
export function intervalBetween(from: SpelledNote, to: SpelledNote): Interval {
  const fifths = fifthsFromF(to) - fifthsFromF(from);
  const letters = 4 * fifths;
  const span = ((letters % 7) + 7) % 7;
  const octaves = (letters - span) / 7;

  const plain = PLAIN[span];
  const steps = (fifths - plain.fifths) / 7;
  const [quality, short] = qualityOf(steps, plain.isPerfect);

  return {
    name: `${quality} ${NUMBERS[span]}`,
    short: `${short}${span + 1}`,
    span,
    fifths,
    cents: fifths * FIFTH_CENTS - 1200 * octaves,
  };
}

/**
 * The quality `steps` sevens of fifths from the plain version: e.g. 0
 * perfect (P) or major (M), -1 minor (m) after a major, 2 doubly augmented (AA).
 */
function qualityOf(steps: number, isPerfect: boolean): [string, string] {
  if (steps === 0) {
    return isPerfect ? ['perfect', 'P'] : ['major', 'M'];
  }
  if (steps === -1 && !isPerfect) {
    return ['minor', 'm'];
  }

  // Past minor, the first step down is diminished.
  const times = steps > 0 ? steps : isPerfect ? -steps : -steps - 1;
  const [word, letter] = steps > 0 ? ['augmented', 'A'] : ['diminished', 'd'];
  const adverb = ['', '', 'doubly ', 'triply ', 'quadruply '][times] ?? `${times}× `;
  return [`${adverb}${word}`, letter.repeat(times)];
}

/** A note as written in a URL: a letter and its signs, "#" or "♯", "x" or "𝄪", "b" or "♭", "𝄫". */
const NOTE = withExamples(/^(?<letter>[A-G])(?<signs>(?:#|♯|x|𝄪|b|♭|𝄫)*)$/u, {
  matches: {
    C: { letter: 'C', signs: '' },
    'F#': { letter: 'F', signs: '#' },
    'B♭♭': { letter: 'B', signs: '♭♭' },
    'Gx#': { letter: 'G', signs: 'x#' },
  },
  rejects: ['H', 'c', 'C#z', '#C', ''],
});

const SIGN_VALUES: Record<string, number> = { '#': 1, '♯': 1, x: 2, '𝄪': 2, b: -1, '♭': -1, '𝄫': -2 };

/** A note from its name, e.g. "Eb" or "F♯", or null; its sharps or flats kept within what the demo allows. */
export function parseNote(text: string): SpelledNote | null {
  const groups = text.trim().match(NOTE)?.groups;
  if (!groups) {
    return null;
  }

  const accidentals = [...groups.signs].reduce((sum, sign) => sum + SIGN_VALUES[sign], 0);
  return {
    letter: groups.letter,
    accidentals: Math.max(-MAX_ACCIDENTALS, Math.min(MAX_ACCIDENTALS, accidentals)),
  };
}

/** The two notes from `?notes=C,E` (written as for parseNote); C and E, a major third, by default. */
export function notesFromParams(params: URLSearchParams): [SpelledNote, SpelledNote] {
  const [first, second] = (params.get('notes') ?? '').split(',').map(parseNote);
  return [first ?? { letter: 'C', accidentals: 0 }, second ?? { letter: 'E', accidentals: 0 }];
}
