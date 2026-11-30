import { describe, expect, it } from 'vitest';

import { activePreset, harmonicsOf, settingsFromParams, sharedFrequencies, type CompatibilitySettings } from './model';

const settings = (ratio: number, root = 100): CompatibilitySettings => ({
  root,
  ratio,
  profiles: { root: 'sawtooth', second: 'sawtooth' },
});

describe('the harmonic compatibility model', () => {
  it('lists each note’s harmonics, leaving out those its profile skips', () => {
    expect(
      harmonicsOf(settings(1.5), 'second')
        .slice(0, 3)
        .map((h) => h.frequency),
    ).toEqual([150, 300, 450]);
    expect(
      harmonicsOf({ ...settings(1.5), profiles: { root: 'square', second: 'sawtooth' } }, 'root').map((h) => h.n),
    ).toEqual([1, 3, 5, 7, 9, 11, 13, 15]);
  });

  it('finds the frequencies both notes share, most for small whole-number ratios', () => {
    // 3:2 — the root's harmonics 3, 6, 9, 12, 15 meet the second note's 2, 4, 6, 8, 10.
    expect(sharedFrequencies(settings(1.5)).map(({ root }) => root.n)).toEqual([3, 6, 9, 12, 15]);
    expect(sharedFrequencies(settings(2))).toHaveLength(8);
    expect(sharedFrequencies(settings(7 / 6))).toHaveLength(2);
    expect(sharedFrequencies(settings(1.51))).toHaveLength(0);
  });

  it('recognizes the presets', () => {
    expect(activePreset(4 / 3)).toBe('4:3');
    expect(activePreset(1.34)).toBeUndefined();
  });

  it('reads its starting settings from the embed URL', () => {
    expect(settingsFromParams(new URLSearchParams(''))).toEqual(settings(1.5));
    expect(settingsFromParams(new URLSearchParams('root=220&ratio=5:4&profile2=triangle'))).toEqual({
      root: 220,
      ratio: 1.25,
      profiles: { root: 'sawtooth', second: 'triangle' },
    });
    expect(settingsFromParams(new URLSearchParams('root=9000&ratio=9')).root).toBe(400);
    expect(settingsFromParams(new URLSearchParams('ratio=9')).ratio).toBe(3);
  });
});
