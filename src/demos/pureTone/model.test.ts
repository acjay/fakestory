import { describe, expect, it } from 'vitest';

import { changeWave, settingsFromParams, startWave, waveValue, WINDOW } from './model';

describe('the pure tone model', () => {
  it('draws a sine at the frequency and amplitude, 100 times slower', () => {
    const wave = startWave({ frequency: 100, amplitude: 0.5 });

    // 100 Hz: one cycle in 10 ms of the waveform, which the sweep takes 1 second to cross.
    expect(waveValue(wave, 0)).toBeCloseTo(0);
    expect(waveValue(wave, 0.25)).toBeCloseTo(0.5);
    expect(waveValue(wave, 0.75)).toBeCloseTo(-0.5);
    expect(WINDOW).toBe(0.05);
  });

  it('changes only the rest of the wave, carrying on in step', () => {
    const before = startWave({ frequency: 100, amplitude: 1 });
    const after = changeWave(before, 1.25, { frequency: 200, amplitude: 1 });

    // What was drawn stays the same.
    expect(waveValue(after, 0.25)).toBeCloseTo(waveValue(before, 0.25));

    // No jump where it changes, and the new frequency from there on.
    expect(waveValue(after, 1.25)).toBeCloseTo(waveValue(before, 1.25));
    expect(waveValue(after, 1.25 + 0.25)).toBeCloseTo(-1); // half a cycle at 200 Hz, from the top to the bottom
  });

  it('glides the amplitude to its new value', () => {
    const after = changeWave(startWave({ frequency: 100, amplitude: 1 }), 0.25, { frequency: 100, amplitude: 0 });

    expect(waveValue(after, 0.25)).toBeCloseTo(1);
    expect(Math.abs(waveValue(after, 0.27))).toBeGreaterThan(0.3);
    expect(waveValue(after, 1.25)).toBeCloseTo(0);
  });

  it('reads its starting settings from the embed URL, within bounds', () => {
    expect(settingsFromParams(new URLSearchParams(''))).toEqual({ frequency: 100, amplitude: 0.5 });
    expect(settingsFromParams(new URLSearchParams('frequency=444&amplitude=80'))).toEqual({
      frequency: 440,
      amplitude: 0.8,
    });
    expect(settingsFromParams(new URLSearchParams('frequency=5000&amplitude=-3'))).toEqual({
      frequency: 1000,
      amplitude: 0,
    });
  });
});
