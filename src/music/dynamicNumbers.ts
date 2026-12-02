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

/** The intervals an expression can use, by name, as frequency ratios. Add more here. */
export const INTERVALS: Record<string, number> = {
  octave: 2,
  'perfect fifth': 3 / 2,
  'perfect fourth': 4 / 3,
};

const BASE = 'base tone';

/** A sign between an expression's terms, and the spaces around it. */
const SIGN = withExamples(/\s*(?<sign>[+−-])\s*/, {
  matches: { 'base tone + octave': { sign: '+' }, 'base tone − 2 fifths': { sign: '−' }, 'a-b': { sign: '-' } },
  rejects: ['base tone', 'octave'],
});

/** A term after a sign: a count, if any, then the interval, in the singular. */
const TERM = withExamples(/^(?:(?<count>\d+)\s+)?(?<interval>.+?)s?$/, {
  matches: {
    octave: { interval: 'octave' },
    '2 octaves': { count: '2', interval: 'octave' },
    'perfect fifths': { interval: 'perfect fifth' },
  },
  rejects: [''],
});

/**
 * The frequency ratio to the base tone an expression describes, or null if
 * it isn't one we understand. E.g. "base tone - octave" is 1/2. An interval
 * can be counted, e.g. "base tone + 2 octaves".
 */
export function expressionRatio(expression: string): number | null {
  // Split at each sign, keeping the signs: ["base tone", "+", "octave"].
  const terms = expression.trim().toLowerCase().split(SIGN);
  if (terms[0] !== BASE) {
    return null;
  }

  let ratio = 1;
  for (let i = 1; i < terms.length; i += 2) {
    const sign = terms[i] === '+' ? 1 : -1;
    const term = terms[i + 1]?.match(TERM)?.groups;
    const interval = term ? INTERVALS[term.interval] : undefined;
    if (!term || interval === undefined) {
      return null;
    }
    ratio *= interval ** (sign * Number(term.count ?? 1));
  }

  return ratio;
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
  const ratio = expressionRatio(expression);
  if (ratio === null) {
    return `"${expression}" isn't an expression we understand (e.g. "base tone + octave").`;
  }

  const number = text.match(NUMBER)?.[0];
  if (number === undefined) {
    return `the marked text has no number.`;
  }

  const expected = formatFrequency(DEFAULT_BASE_FREQUENCY * ratio);
  return Number(number) === Number(expected)
    ? null
    : `the text says ${number}, but "${expression}" is ${expected} at the default base tone.`;
}
