import { describe, expect, it } from 'vitest';

import { pluralPattern, singular } from './plurals';

describe('plurals', () => {
  it('make the last word singular', () => {
    expect(singular('perfect fifths')).toBe('perfect fifth');
    expect(singular('Frequencies')).toBe('Frequency');
    expect(singular('pitches')).toBe('pitch');
    expect(singular('scales')).toBe('scale');
    expect(singular('octave')).toBe('octave');
  });

  it('leave words that only look plural', () => {
    for (const word of ['bass', 'chorus', 'thesis', 'series', 'Hz']) {
      expect(singular(word)).toBe(word);
    }
  });

  it('match a name and its plural', () => {
    const matches = (name: string, text: string) =>
      new RegExp(`^${pluralPattern(name, (each) => each.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))}$`, 'i').test(text);

    expect(matches('perfect fifth', 'perfect fifths')).toBe(true);
    expect(matches('perfect fifth', 'perfect   fifth')).toBe(true);
    expect(matches('frequency', 'frequencies')).toBe(true);
    expect(matches('frequency', 'frequency')).toBe(true);
    expect(matches('pitch', 'pitches')).toBe(true);
    expect(matches('key', 'keys')).toBe(true);
    expect(matches('scale', 'scalees')).toBe(false);
  });
});
