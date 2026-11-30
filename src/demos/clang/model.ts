/**
 * The clang demo's model: a struck, inharmonic sound, like a metal bar.
 * Its four partials sit at frequencies that aren't whole multiples of the
 * lowest, and each dies away at its own rate, the higher ones sooner.
 *
 * Ported from the original uploaded HTML demo.
 */

import { STRUCK_DURATION, struckEnvelopeAt, type InharmonicPartial, type Voice } from '../../audio/voices';

/** The lowest partial's frequency, in hertz. */
export const LOWEST = 200;

/** The partials' frequencies, in hertz, with their amplitudes and decay time constants (seconds). */
const PARTIALS = [
  { frequency: 200, amplitude: 1, decay: 0.5 },
  { frequency: 283, amplitude: 0.8, decay: 0.42 },
  { frequency: 451, amplitude: 0.65, decay: 0.32 },
  { frequency: 637, amplitude: 0.45, decay: 0.25 },
];

export const PARTIAL_FREQUENCIES = PARTIALS.map((partial) => partial.frequency);

/** How long the clang rings, in seconds. */
export const DURATION = STRUCK_DURATION;

/** The clang as a voice for the audio engine, played at LOWEST. */
export const CLANG: Voice = {
  kind: 'inharmonic',
  partials: PARTIALS.map(({ frequency, amplitude, decay }): InharmonicPartial => ({
    ratio: frequency / LOWEST,
    amplitude,
    decay,
  })),
};

/** How much of the waveform the graph shows, in seconds (50 ms). */
export const GRAPH_WINDOW = 0.05;

/** The combined waveform at time t (seconds), strike and decay included, in the partials' own units. */
export function clangValue(t: number): number {
  return PARTIALS.reduce(
    (sum, { frequency, amplitude, decay }, i) =>
      sum + amplitude * struckEnvelopeAt(i + 1, t, DURATION, decay) * Math.sin(2 * Math.PI * frequency * t),
    0,
  );
}
