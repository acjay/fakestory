/**
 * English plurals, for glossary terms: a term is named in the singular, and
 * found in the text in either form. Simple rules for the regular plurals,
 * which cover most music terms ("fifths", "frequencies", "pitches"); a term
 * the rules get wrong can opt out with "(sic)" (see src/annotations.ts).
 */

import { withExamples } from './regex.ts';

/** Words that look plural but aren't, or are the same in both. */
const UNCHANGED = new Set(['series', 'species']);

/** A phrase's last word, and everything before it. */
const LAST_WORD = withExamples(/^(?<start>.*?)(?<word>\p{L}+)$/u, {
  matches: {
    'perfect fifths': { start: 'perfect ', word: 'fifths' },
    frequencies: { start: '', word: 'frequencies' },
    'Ré-mi': { start: 'Ré-', word: 'mi' },
  },
  rejects: ['P5', 'fifths!', ''],
});

/** A phrase with its last word in the singular, e.g. "perfect fifths" → "perfect fifth". */
export function singular(phrase: string): string {
  const match = phrase.match(LAST_WORD)?.groups;
  if (!match) {
    return phrase;
  }
  return match.start + singularWord(match.word);
}

function singularWord(word: string): string {
  const lower = word.toLowerCase();
  if (word.length <= 3 || UNCHANGED.has(lower)) {
    return word;
  }

  // frequencies → frequency
  if (/[^aeiou]ies$/.test(lower)) {
    return `${word.slice(0, -3)}${word.at(-3) === 'I' ? 'Y' : 'y'}`;
  }
  // pitches, boxes, passes → pitch, box, pass
  if (/(?:ch|sh|x|z|ss)es$/.test(lower)) {
    return word.slice(0, -2);
  }
  // fifths → fifth, but not bass, chorus or thesis
  if (/s$/.test(lower) && !/(?:ss|us|is)$/.test(lower)) {
    return word.slice(0, -1);
  }
  return word;
}

/**
 * A regular-expression source matching a name and its plural: "fifths?",
 * "frequenc(?:y|ies)", "pitch(?:es)?". `escape` makes the name's own text
 * safe in a pattern; words may be separated by any white space.
 */
export function pluralPattern(name: string, escape: (text: string) => string): string {
  const words = name.trim().split(/\s+/);
  const last = words.pop()!;
  const start = words.map((word) => `${escape(word)}\\s+`).join('');

  if (/[^aeiou]y$/i.test(last)) {
    return `${start}${escape(last.slice(0, -1))}(?:y|ies)`;
  }
  if (/(?:s|x|z|ch|sh)$/i.test(last)) {
    return `${start}${escape(last)}(?:es)?`;
  }
  return `${start}${escape(last)}s?`;
}
