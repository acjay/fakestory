import { describe, expect, it } from 'vitest';

import { accidentalName, intervalBetween, notesFromParams, parseNote, spell, type SpelledNote } from './model';

const note = (text: string) => parseNote(text) as SpelledNote;
const between = (from: string, to: string) => intervalBetween(note(from), note(to));

describe('naming intervals', () => {
  it('names the familiar ones', () => {
    expect(between('C', 'C').name).toBe('perfect unison');
    expect(between('C', 'D').name).toBe('major second');
    expect(between('C', 'Eb').name).toBe('minor third');
    expect(between('C', 'E').name).toBe('major third');
    expect(between('C', 'F').name).toBe('perfect fourth');
    expect(between('C', 'G').name).toBe('perfect fifth');
    expect(between('C', 'A').name).toBe('major sixth');
    expect(between('C', 'Bb').name).toBe('minor seventh');
    expect(between('B', 'F').name).toBe('diminished fifth');
    expect(between('F', 'B').name).toBe('augmented fourth');
  });

  it('gives short names', () => {
    expect(
      ['C,G', 'C,Eb', 'F,B', 'B,F', 'C,E'].map((pair) => between(...(pair.split(',') as [string, string])).short),
    ).toEqual(['P5', 'm3', 'A4', 'd5', 'M3']);
  });

  it('goes round past the octave by letter, from the first note up', () => {
    expect(between('A', 'C').name).toBe('minor third');
    expect(between('G', 'F').name).toBe('minor seventh');
  });

  it('names wacky intervals, many times augmented or diminished', () => {
    expect(between('C', 'C#').name).toBe('augmented unison');
    expect(between('C', 'Cb').name).toBe('diminished unison');
    expect(between('Fb', 'Bx').name).toBe('quadruply augmented fourth');
    expect(between('Fb', 'Bx').short).toBe('AAAA4');
    expect(between('C', 'Ebb').name).toBe('diminished third');
    expect(between('C#', 'Ebb').name).toBe('doubly diminished third');
    expect(between('C', 'Ebbb').name).toBe('doubly diminished third');
    expect(between('C#', 'Ebbb').short).toBe('ddd3');
    expect(between('Cbbbbb', 'G#####').name).toBe('10× augmented fifth');
  });

  it('sizes them in Pythagorean tuning', () => {
    expect(between('C', 'G').cents).toBeCloseTo(702, 0);
    expect(between('C', 'E').cents).toBeCloseTo(408, 0);
    expect(between('C', 'Eb').cents).toBeCloseTo(294, 0);
    expect(between('C', 'C#').cents).toBeCloseTo(114, 0);
    expect(between('C', 'Db').cents).toBeCloseTo(90, 0);
    expect(between('C', 'Cb').cents).toBeCloseTo(-114, 0);
    expect(between('B', 'C').cents).toBeCloseTo(90, 0);
  });
});

describe('the notes', () => {
  it('reads notes with any signs, within five sharps or flats', () => {
    expect(spell(note('F#'))).toBe('F♯');
    expect(spell(note('Bbb'))).toBe('B𝄫');
    expect(spell(note('Gx#'))).toBe('G♯𝄪');
    expect(note('C########').accidentals).toBe(5);
    expect(parseNote('H')).toBeNull();
  });

  it('names the sharps and flats', () => {
    expect([0, 1, -2, 3, 5].map(accidentalName)).toEqual([
      'natural',
      'sharp',
      'double flat',
      'triple sharp',
      '5× sharp',
    ]);
  });

  it('reads the two notes from the URL, C and E by default', () => {
    expect(notesFromParams(new URLSearchParams('notes=F#,Bb')).map(spell)).toEqual(['F♯', 'B♭']);
    expect(notesFromParams(new URLSearchParams()).map(spell)).toEqual(['C', 'E']);
  });
});
