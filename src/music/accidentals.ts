/**
 * Note names with sharps and flats, written in plain text as the story does
 * ("C#", "Bb"), shown with the proper symbols ("C♯", "B♭"). Only a note
 * letter, A to G, with a single "#" or "b" right after it, standing alone,
 * counts: "Ab" becomes A♭, but "Abe", "Bbb" and "C##" are left alone.
 */

import { replaceMatches, withExamples } from '../regex.ts';

const ACCIDENTAL = withExamples(/(?<![\p{L}\p{N}_])(?<letter>[A-G])(?<sign>[b#])(?![\p{L}\p{N}_#])/gu, {
  matches: {
    'C# and': { letter: 'C', sign: '#' },
    'from Bb.': { letter: 'B', sign: 'b' },
  },
  rejects: ['Abe', 'Bbb', 'C##', 'Hb', 'cb', '2Ab'],
});

export function withAccidentals(text: string): string {
  return replaceMatches(text, ACCIDENTAL, ({ letter, sign }) => `${letter}${sign === '#' ? '♯' : '♭'}`);
}
