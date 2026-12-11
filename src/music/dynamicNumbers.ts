/**
 * Numbers in the story that follow the reader's base tone.
 *
 * The author marks a number in Notion with a comment like
 * "Dynamic: base tone + octave + perfect fifth" on the text "600Hz". The
 * expression is the note's frequency relative to the base tone: intervals
 * stack up (+) or down (−), each multiplying or dividing by its ratio. The
 * reader then shows the number for the reader's own base tone, keeping the
 * text's style ("600Hz" at 200 Hz becomes "825Hz" at 275 Hz).
 */

import { DEFAULT_BASE_FREQUENCY } from './pitch.ts';
import { withExamples } from '../regex.ts';

/**
 * The intervals an expression can name, each in three tunings:
 *
 * - `fifths`: how many perfect fifths (3:2) up, or down if negative, stack
 *   to it, brought within an octave, for Pythagorean tuning.
 * - `just`: its ratio in just intonation, the simple whole-number ratio the
 *   story uses (a just minor seventh is 9:5, as in its retuned scale).
 * - `semitones`: its size in 12-tone equal temperament, each 2^(1/12).
 */
const NAMED_INTERVALS: Record<string, { fifths: number; just: number; semitones: number }> = {
  unison: { fifths: 0, just: 1, semitones: 0 },
  'minor second': { fifths: -5, just: 16 / 15, semitones: 1 },
  'major second': { fifths: 2, just: 9 / 8, semitones: 2 },
  'minor third': { fifths: -3, just: 6 / 5, semitones: 3 },
  'major third': { fifths: 4, just: 5 / 4, semitones: 4 },
  'perfect fourth': { fifths: -1, just: 4 / 3, semitones: 5 },
  'augmented fourth': { fifths: 6, just: 45 / 32, semitones: 6 },
  'diminished fifth': { fifths: -6, just: 64 / 45, semitones: 6 },
  'perfect fifth': { fifths: 1, just: 3 / 2, semitones: 7 },
  'minor sixth': { fifths: -4, just: 8 / 5, semitones: 8 },
  'major sixth': { fifths: 3, just: 5 / 3, semitones: 9 },
  'minor seventh': { fifths: -2, just: 9 / 5, semitones: 10 },
  'major seventh': { fifths: 5, just: 15 / 8, semitones: 11 },
};

/** The tunings an interval can be named in, by the words for them. */
const TUNINGS: Record<string, 'pythagorean' | 'just' | '12tet'> = {
  pythagorean: 'pythagorean',
  just: 'just',
  pure: 'just',
  '12tet': '12tet',
  '12-tet': '12tet',
  'equal-tempered': '12tet',
};

/**
 * The intervals that need no tuning, being the same in Pythagorean tuning
 * and just intonation, as the story first meets them. Each can still take
 * one, e.g. "12tet perfect fifth".
 */
const UNTUNED: Record<string, number> = {
  unison: 1,
  octave: 2,
  'perfect fifth': 3 / 2,
  'perfect fourth': 4 / 3,
};

/** The intervals an expression can use, by name, as frequency ratios: each tuning of each named interval, and the untuned ones. */
export const INTERVALS: Record<string, number> = {
  ...UNTUNED,
  ...Object.fromEntries(
    Object.entries(TUNINGS).flatMap(([word, tuning]) => [
      [`${word} octave`, 2],
      ...Object.entries(NAMED_INTERVALS).map(([name, interval]) => [`${word} ${name}`, tuned(interval, tuning)]),
    ]),
  ),
};

/** An interval's ratio in a tuning. */
function tuned(
  interval: { fifths: number; just: number; semitones: number },
  tuning: 'pythagorean' | 'just' | '12tet',
) {
  switch (tuning) {
    case 'pythagorean': {
      // Stack the fifths, then bring the result within the octave above.
      let ratio = 1.5 ** interval.fifths;
      while (ratio >= 2) ratio /= 2;
      while (ratio < 1) ratio *= 2;
      return ratio;
    }
    case 'just':
      return interval.just;
    case '12tet':
      return 2 ** (interval.semitones / 12);
  }
}

const BASE = 'base tone';

/** A sign between an expression's terms, and the spaces around it. */
const SIGN = withExamples(/\s*(?<sign>[+−]|-(?!tet|tempered))\s*/, {
  matches: { 'base tone + octave': { sign: '+' }, 'base tone − 2 fifths': { sign: '−' }, 'a-b': { sign: '-' } },
  rejects: ['base tone', 'octave', '12-tet major third', 'equal-tempered fifth'],
});

/** A term after a sign: a count, if any, then the interval, in the singular. */
const TERM = withExamples(/^(?:(?<count>\d+)\s+)?(?<interval>.+?)s?$/, {
  matches: {
    octave: { interval: 'octave' },
    '2 octaves': { count: '2', interval: 'octave' },
    'perfect fifths': { interval: 'perfect fifth' },
    'pythagorean major second': { interval: 'pythagorean major second' },
    '2 just major thirds': { count: '2', interval: 'just major third' },
  },
  rejects: [''],
});

/**
 * The frequency ratio to the base tone an expression describes, or null if
 * it isn't one we understand. E.g. "base tone - octave" is 1/2. An interval
 * can be counted, e.g. "base tone + 2 octaves", and tuned, e.g. "base tone +
 * Pythagorean major second" (9/8) or "base tone + just major third" (5/4).
 */
export function expressionRatio(expression: string): number | null {
  const result = parseExpression(expression);
  return 'ratio' in result ? result.ratio : null;
}

/** An expression's ratio, or what's wrong with it. */
function parseExpression(expression: string): { ratio: number } | { problem: string } {
  const unknown = { problem: `"${expression}" isn't an expression we understand (e.g. "base tone + octave").` };

  // Split at each sign, keeping the signs: ["base tone", "+", "octave"].
  const terms = expression.trim().toLowerCase().split(SIGN);
  if (terms[0] !== BASE) {
    return unknown;
  }

  let ratio = 1;
  for (let i = 1; i < terms.length; i += 2) {
    const sign = terms[i] === '+' ? 1 : -1;
    const term = terms[i + 1]?.match(TERM)?.groups;
    const interval = term ? INTERVALS[term.interval] : undefined;

    // An interval that differs between tunings, named without one: say which it could be.
    if (term && interval === undefined && term.interval in NAMED_INTERVALS) {
      return {
        problem:
          `"${term.interval}" in "${expression}" needs a tuning: ` +
          `e.g. "Pythagorean ${term.interval}", "just ${term.interval}" or "12tet ${term.interval}".`,
      };
    }
    if (!term || interval === undefined) {
      return unknown;
    }
    ratio *= interval ** (sign * Number(term.count ?? 1));
  }

  return { ratio };
}

/** The first number in some text, e.g. "200" in "200Hz", with where it is. */
const NUMBER = withExamples(/\d+(?:\.\d+)?/, {
  matches: { '200Hz': '200', 'at 206.3 Hz': '206.3', 'α2 is 400': '2' },
  rejects: ['Hz', 'octave'],
});

/**
 * The text with its number replaced by the frequency for this base tone,
 * rounded to one decimal place where needed: "200Hz" → "275Hz", "150 Hz"
 * → "206.3 Hz". Text without a number is returned unchanged.
 */
export function withFrequency(text: string, ratio: number, baseFrequency: number): string {
  return text.replace(NUMBER, formatFrequency(baseFrequency * ratio));
}

/** Whole numbers where exact, otherwise one decimal place. */
export function formatFrequency(hertz: number): string {
  const rounded = Math.round(hertz * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/**
 * Whether marked text agrees with its expression at the default base tone,
 * e.g. "base tone + octave" on "400Hz". A problem description, or null.
 */
export function dynamicProblem(text: string, expression: string): string | null {
  const parsed = parseExpression(expression);
  if ('problem' in parsed) {
    return parsed.problem;
  }
  const { ratio } = parsed;

  const number = text.match(NUMBER)?.[0];
  if (number === undefined) {
    return `the marked text has no number.`;
  }

  const expected = formatFrequency(DEFAULT_BASE_FREQUENCY * ratio);
  return Number(number) === Number(expected)
    ? null
    : `the text says ${number}, but "${expression}" is ${expected} at the default base tone.`;
}
