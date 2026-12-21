/**
 * Standard note names written in the story's plain text ("C", "F#", "B♭"),
 * found so they can be set apart from the words around them, in the math
 * italic the Greek note names use.
 *
 * Any capital A to G standing alone counts, with or without a sharp or flat,
 * except where it's ordinary English:
 *
 * - "A" as an article: at the start of a sentence and followed by a word ("A
 *   tone is…"), or followed by a capitalized word, as in a title ("A Geometry
 *   of Music"). In a table, a lone "A" is always a note.
 * - A middle initial: a letter right after a capitalized name and followed
 *   by a period ("Thomas A. Jerse").
 *
 * A note the rules miss can be written as an equation in Notion instead.
 */

import { withExamples } from '../regex.ts';

/** A note name found in some text: where it is, its letter and any sharps or flats. */
export type LetterNote = { index: number; length: number; letter: string; accidental: string };

/**
 * A letter A to G standing alone, with any sharps or flats: one "#" or "b",
 * or any of ♯ ♭ 𝄪 𝄫. A hyphen or slash may join it to other words ("C-major",
 * "middle-C", "A#/Bb"), but letters, digits or apostrophes may not ("Abe",
 * "A440", "A's").
 */
const LETTER_NOTE = withExamples(
  /(?<![\p{L}\p{N}_'’.#♯♭])(?<letter>[A-G])(?<accidental>[♯♭𝄪𝄫]+|#|b)?(?![\p{L}\p{N}_'’#♯♭𝄪𝄫])/gu,
  {
    matches: {
      'from C to': { letter: 'C' },
      'F# and': { letter: 'F', accidental: '#' },
      'is Bb.': { letter: 'B', accidental: 'b' },
      'F𝄪 up': { letter: 'F', accidental: '𝄪' },
      'A#/Bb': { letter: 'A', accidental: '#' },
      'the C-major scale': { letter: 'C' },
      'middle-C': { letter: 'C' },
    },
    rejects: ['Abe', 'A440', 'C##', 'Bbb', "A's", 'H', 'c', '2B', 'e.g.'],
  },
);

/** The word after a letter: a capitalized word (a title), or any word at the start of a sentence. */
const NEXT_WORD = withExamples(/^ (?<word>[\p{L}\p{N}][\p{L}\p{N}'’-]*)/u, {
  matches: { ' tone is': { word: 'tone' }, ' 12-tone': { word: '12-tone' }, ' Geometry of': { word: 'Geometry' } },
  rejects: ['-tone', ': 0 cents', ''],
});

/** A note name by itself, to tell "A B C" (notes) from "A Geometry" (a title). */
const NOTE_WORD = withExamples(/^[A-G](?:[♯♭𝄪𝄫]+|#|b)?$/u, {
  matches: { B: 'B', Bb: 'Bb', 'C♯': 'C♯' },
  rejects: ['Be', 'DSP', 'Geometry'],
});

/** Where a sentence ends just before: a full stop, maybe closing quotes or brackets, then a space. */
const SENTENCE_END = withExamples(/[.!?][”"’)\]]*\s+[“"‘(\[]*$/u, {
  matches: { 'equal! ': '! ', 'ratios. ': '. ', 'it.” “': '.” “' },
  rejects: ['note ', 'Prof. Dimitry', 'Temperament: '],
});

/** Opening quotes or brackets at the very start of a block. */
const BLOCK_START = /^[\s“"‘(\[]*$/u;

/** A capitalized name right before, as in "Thomas " before an initial. */
const NAME_BEFORE = withExamples(/\b\p{Lu}\p{Ll}+ $/u, {
  matches: { 'and Thomas ': 'Thomas ', 'Laitz, Steven ': 'Steven ' },
  rejects: ['being ', 'from E to '],
});

/** The note names in some text; see the top of this file for what counts. */
export function findLetterNotes(text: string, { inTable = false } = {}): LetterNote[] {
  const notes: LetterNote[] = [];

  for (const match of text.matchAll(LETTER_NOTE)) {
    const { letter = '', accidental = '' } = match.groups ?? {};
    const before = text.slice(0, match.index);
    const after = text.slice(match.index + match[0].length);
    const startsSentence = BLOCK_START.test(before) || SENTENCE_END.test(before);

    // "A" as an article, unless the next word is itself a note ("A B C").
    if (letter === 'A' && !accidental && !inTable) {
      const word = after.match(NEXT_WORD)?.groups?.word;
      if (word && !NOTE_WORD.test(word) && (startsSentence || /^\p{Lu}/u.test(word))) {
        continue;
      }
    }

    // A middle initial: "Thomas A. Jerse".
    if (!accidental && !startsSentence && after.startsWith('.') && NAME_BEFORE.test(before)) {
      continue;
    }

    notes.push({ index: match.index, length: match[0].length, letter, accidental });
  }

  return notes;
}

/** A note's sharps or flats as symbols: "#" → "♯", "b" → "♭". */
export function accidentalSymbols(accidental: string): string {
  return accidental.replace('#', '♯').replace(/^b$/, '♭');
}
