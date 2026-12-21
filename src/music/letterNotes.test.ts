import { describe, expect, it } from 'vitest';

import { accidentalSymbols, findLetterNotes } from './letterNotes';

/** The notes found, as the text they cover. */
function notesIn(text: string, options?: { inTable?: boolean }): string[] {
  return findLetterNotes(text, options).map(({ index, length }) => text.slice(index, index + length));
}

describe('findLetterNotes', () => {
  it('finds lone letters, with their sharps and flats', () => {
    expect(notesIn('the minor third gap from A to C, B to D, D to F, and E to G')).toEqual([
      'A',
      'C',
      'B',
      'D',
      'D',
      'F',
      'E',
      'G',
    ]);
    expect(notesIn('Our 12th note was A#. Notes 13 and 14 are E# and B#.')).toEqual(['A#', 'E#', 'B#']);
    expect(notesIn('two more notes, A#/Bb and D#/Eb.')).toEqual(['A#', 'Bb', 'D#', 'Eb']);
    expect(notesIn('Note 15 is called F𝄪, above G♯.')).toEqual(['F𝄪', 'G♯']);
  });

  it('finds letters joined by hyphens', () => {
    expect(notesIn('A-major (A, C#, E) and middle-C')).toEqual(['A', 'A', 'C#', 'E', 'C']);
  });

  it('leaves out letters inside words and numbers', () => {
    expect(notesIn('Abe, A440, A4 and the A’s')).toEqual([]);
  });

  it('leaves out "A" starting a sentence', () => {
    expect(notesIn('A tone is a sound.')).toEqual([]);
    expect(notesIn('That’s almost completely equal! A 12-tone scale')).toEqual([]);
    expect(notesIn('“A keyboard,” she said.')).toEqual([]);
  });

  it('keeps a note that starts a sentence without a word after it', () => {
    expect(notesIn('A: 0 cents')).toEqual(['A']);
    expect(notesIn('A#/Bb: 100 cents')).toEqual(['A#', 'Bb']);
    expect(notesIn('Some notes are the same. A, B, D, E.')).toEqual(['A', 'B', 'D', 'E']);
    expect(notesIn('A B C D E F G are the letters.')).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
  });

  it('keeps a note in the middle of a sentence', () => {
    expect(notesIn('In this standard, the A above middle-C is tuned to 440Hz.')).toEqual(['A', 'C']);
    expect(notesIn('we would call the tonic of that scale A.')).toEqual(['A']);
  });

  it('leaves out "A" before a capitalized word, as in a title', () => {
    expect(notesIn('Tuning and Temperament: A Historical Study')).toEqual([]);
    expect(notesIn('whose book, A Geometry of Music, was')).toEqual([]);
    expect(notesIn('Also cataloged as A DSP Primer.')).toEqual([]);
  });

  it('counts every lone letter in a table as a note', () => {
    expect(notesIn('A P5 M3', { inTable: true })).toEqual(['A']);
    expect(notesIn('A', { inTable: true })).toEqual(['A']);
  });

  it('leaves out middle initials, but not notes ending a sentence', () => {
    expect(notesIn('Dodge, Charles, and Thomas A. Jerse.')).toEqual([]);
    expect(notesIn('Laitz, Steven G., and Christopher Bartlette.')).toEqual([]);
    expect(notesIn('Our base note ends up being F. Then')).toEqual(['F']);
    expect(notesIn('the perfect fifth from G to D. In this')).toEqual(['G', 'D']);
  });
});

describe('accidentalSymbols', () => {
  it('turns "#" and "b" into symbols, and leaves symbols as they are', () => {
    expect(accidentalSymbols('#')).toBe('♯');
    expect(accidentalSymbols('b')).toBe('♭');
    expect(accidentalSymbols('𝄪')).toBe('𝄪');
    expect(accidentalSymbols('')).toBe('');
  });
});
