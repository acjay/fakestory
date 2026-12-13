/**
 * Pitch distances in the story's text, in the reader's choice of units.
 *
 * The story measures how far apart notes are in cents (1200 to the octave),
 * but by default the reader sees them in octaves: "702 cents" reads "0.585
 * octaves". A reader who knows cents can switch back (src/pitchUnits.ts).
 *
 * Distances are found in the text as numbers with a unit: "702 cents", "a
 * 90 cent gap", "+204¢", and lists sharing one unit, "90 and 114 cents".
 */

import { CENTS_PER_OCTAVE } from './pitch.ts';
import { withExamples } from '../regex.ts';

export type PitchUnits = 'octaves' | 'cents';

/** A number as the story writes one: "702", "1200", "23.46", "1,200". */
const NUMBER = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?`;

/** What may join numbers sharing a unit: ", ", " and ", " or ", " to ", "–". */
const JOINER = String.raw`,\s*|\s+(?:and|or|to)\s+|\s*–\s*`;

/**
 * A distance in cents: a sign, if any (a hyphen only if it's right before the
 * number), one or more numbers, and the unit after them: "cents", "cent" (as
 * in "a 90 cent gap") or "¢". Not a number inside a word or a longer number,
 * e.g. the 2 of "α2".
 */
const PITCH_DISTANCE = withExamples(
  new RegExp(
    String.raw`(?<![\p{L}\p{N}.,])(?<sign>[+−±]|-(?=\d))?(?<numbers>(?:${NUMBER})(?:(?:${JOINER})(?:${NUMBER}))*)(?<space>\s?)(?<unit>cents\b|cent\b|¢)`,
    'gu',
  ),
  {
    matches: {
      'add 702 cents to': { numbers: '702', space: ' ', unit: 'cents' },
      'a 90 cent gap': { numbers: '90', space: ' ', unit: 'cent' },
      'jumps +204¢': { sign: '+', numbers: '204', space: '', unit: '¢' },
      'down −702 cents': { sign: '−', numbers: '702', space: ' ', unit: 'cents' },
      'sizes: 90 and 114 cents': { numbers: '90 and 114', space: ' ', unit: 'cents' },
      'about 23.46 cents': { numbers: '23.46', space: ' ', unit: 'cents' },
    },
    rejects: ['measured in cents', 'α2 cents', '702 centimeters', 'percents', '702'],
  },
);

/** A run of text, or a distance found in it, with what it says in each unit. */
export type TextPart = string | { text: string; inCents: string; inOctaves: string };

/** Text split into plain runs and the pitch distances in it. */
export function splitPitchDistances(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;

  for (const match of text.matchAll(PITCH_DISTANCE)) {
    const { sign = '', numbers, space, unit } = match.groups!;
    const start = match.index!;
    if (start > last) {
      parts.push(text.slice(last, start));
    }

    parts.push({ text: match[0], inCents: match[0], inOctaves: sign + inOctaves(numbers, space, unit) });
    last = start + match[0].length;
  }

  if (last < text.length) {
    parts.push(text.slice(last));
  }
  return parts;
}

/** Numbers alone in a run of numbers sharing a unit, e.g. "90" and "114" in "90 and 114". */
const EACH_NUMBER = withExamples(new RegExp(NUMBER, 'g'), {
  matches: { '90 and 114': '90', '1,200': '1,200', '23.46': '23.46' },
  rejects: ['and', ', '],
});

/**
 * The same numbers and unit in octaves: "702" "cents" → "0.585 octaves", a
 * "90 cent" gap → a "0.075 octave" gap, "1200" → "1 octave", "204¢" →
 * "0.170 oct".
 */
function inOctaves(numbers: string, space: string, unit: string): string {
  const values: number[] = [];
  const converted = numbers.replace(EACH_NUMBER, (number) => {
    const octaves = Number(number.replace(/,/g, '')) / CENTS_PER_OCTAVE;
    values.push(octaves);
    return formatOctaves(octaves, decimalsOf(number));
  });

  // "cent" before a noun ("a 90 cent gap") stays singular, and so does exactly one octave.
  const isOne = values.length === 1 && values[0] === 1;
  const word = unit === '¢' ? 'oct' : unit === 'cent' || isOne ? 'octave' : 'octaves';
  return `${converted}${unit === '¢' ? ' ' : space}${word}`;
}

/** How many decimal places a number is written with: 0 for "702", 2 for "23.46". */
function decimalsOf(number: string): number {
  return number.split('.')[1]?.length ?? 0;
}

/**
 * A distance in octaves, to about the same precision as it was in cents: a
 * whole number of octaves as it is ("1", "2"), others to three decimal
 * places, one more for each the cents had ("0.585", "0.01955").
 */
export function formatOctaves(octaves: number, centsDecimals = 0): string {
  if (Number.isInteger(octaves)) {
    return String(octaves);
  }
  return octaves.toFixed(3 + centsDecimals);
}

/** A demo's label for a distance as it should be read aloud: "+702¢" → "+702 cents", "0.585 oct" → "0.585 octaves", "1 oct" → "1 octave". */
export function spokenDistance(label: string): string {
  return label
    .replace(/(?<![\d.])1¢/g, '1 cent')
    .replace(/¢/g, ' cents')
    .replace(/(?<![\d.])1 oct\b/g, '1 octave')
    .replace(/ oct\b/g, ' octaves');
}

/**
 * A distance for a demo's labels, from its cents, in the chosen units:
 * "702¢" or "0.585 oct", with a sign if asked, e.g. "+702¢" or "−0.585 oct".
 * Cents are rounded to whole numbers, as the demos show them. Without the
 * unit, for labels whose unit is plain from around them: "+204" or "+0.170".
 */
export function formatDistance(cents: number, units: PitchUnits, { signed = false, withUnit = true } = {}): string {
  const sign = signed ? (cents < 0 ? '−' : '+') : cents < 0 ? '−' : '';
  const size = Math.abs(cents);
  const number = units === 'cents' ? String(Math.round(size)) : formatOctaves(Math.round(size) / CENTS_PER_OCTAVE);
  const unit = !withUnit ? '' : units === 'cents' ? '¢' : ' oct';
  return `${sign}${number}${unit}`;
}

/** Text with each distance in cents written in the given units: "Add 702 cents" → "Add 0.585 octaves". */
export function textInUnits(text: string, units: PitchUnits): string {
  if (units === 'cents') {
    return text;
  }
  // "an octave (1200 cents)" would read "an octave (1 octave)": the gloss only helps in cents.
  return splitPitchDistances(text)
    .map((part) => (typeof part === 'string' ? part : part.inOctaves))
    .join('')
    .replace(/(?<=\boctave) \(1 octave\)/g, '');
}
