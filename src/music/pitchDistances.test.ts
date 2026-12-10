import { describe, expect, it } from 'vitest';

import { formatDistance, formatOctaves, splitPitchDistances, spokenDistance, textInUnits } from './pitchDistances';

/** The text, with each distance as it reads in octaves. */
const inOctaves = (text: string) =>
  splitPitchDistances(text)
    .map((part) => (typeof part === 'string' ? part : part.inOctaves))
    .join('');

describe('pitch distances in the story', () => {
  it('reads cents as octaves', () => {
    expect(inOctaves('Add 702 cents to α1.')).toBe('Add 0.585 octaves to α1.');
    expect(inOctaves('α2 at 1200 cents (498 cent gap)')).toBe('α2 at 1 octave (0.415 octave gap)');
    expect(inOctaves('two gap sizes: 90 and 204 cents.')).toBe('two gap sizes: 0.075 and 0.170 octaves.');
    expect(inOctaves('a jump of +702¢')).toBe('a jump of +0.585 oct');
    expect(inOctaves('it is 2400 cents up')).toBe('it is 2 octaves up');
  });

  it('keeps the precision of cents written with decimals', () => {
    expect(inOctaves('a comma of 23.46 cents')).toBe('a comma of 0.01955 octaves');
  });

  it('leaves the cents as they were, for readers who prefer them', () => {
    const parts = splitPitchDistances('γ1 at 204 cents above α1');
    expect(parts).toEqual([
      'γ1 at ',
      { text: '204 cents', inCents: '204 cents', inOctaves: '0.170 octaves' },
      ' above α1',
    ]);
  });

  it('leaves alone the word on its own, and numbers that aren’t distances', () => {
    expect(splitPitchDistances('measured in cents, at 200 Hz, α2')).toEqual(['measured in cents, at 200 Hz, α2']);
  });
});

describe('formatting distances', () => {
  it('gives whole octaves as they are, others to three places', () => {
    expect(formatOctaves(1)).toBe('1');
    expect(formatOctaves(702 / 1200)).toBe('0.585');
  });

  it('labels demos in either unit, signed if asked', () => {
    expect(formatDistance(701.955, 'cents', { signed: true })).toBe('+702¢');
    expect(formatDistance(701.955, 'octaves', { signed: true })).toBe('+0.585 oct');
    expect(formatDistance(-114, 'octaves')).toBe('−0.095 oct');
    expect(formatDistance(1200, 'octaves')).toBe('1 oct');
    expect(formatDistance(204, 'octaves', { signed: true, withUnit: false })).toBe('+0.170');
    expect(formatDistance(204, 'cents', { signed: true, withUnit: false })).toBe('+204');
  });

  it('rewrites demo captions in either unit', () => {
    expect(textInUnits('Add 702 cents to γ', 'octaves')).toBe('Add 0.585 octaves to γ');
    expect(textInUnits('Add 702 cents to γ', 'cents')).toBe('Add 702 cents to γ');
    expect(textInUnits('Add α2 an octave (1200 cents) above α1.', 'octaves')).toBe('Add α2 an octave above α1.');
  });

  it('spells out demo labels for screen readers', () => {
    expect(spokenDistance('+702¢')).toBe('+702 cents');
    expect(spokenDistance('1¢ and 11¢')).toBe('1 cent and 11 cents');
    expect(spokenDistance('−1 oct, 0.585 oct and 21 oct')).toBe('−1 octave, 0.585 octaves and 21 octaves');
  });
});
