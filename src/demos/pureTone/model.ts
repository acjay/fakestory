/**
 * The pure tone demo's model: a sine wave, slowed down 100 times so its
 * shape can be watched as it plays.
 *
 * The tone plays for 5 seconds, and the graph shows the first 50
 * milliseconds of its waveform, swept from left to right over those 5
 * seconds. The reader can change the frequency and amplitude while it plays:
 * a change shapes the wave from then on, and what's already been drawn
 * stays as it was. So the wave is kept as segments, each starting where the
 * last one ended, in step (the phase carries on) and with the amplitude
 * gliding to its new value.
 *
 * Ported from the original uploaded HTML demo. Times here are the sweep's,
 * in seconds (0–5); the waveform's own time is 100 times smaller.
 */

/** How long the tone plays, and the sweep takes, in seconds. */
export const DURATION = 5;

/** How much slower the graph is than the sound. */
export const SLOWDOWN = 100;

/** How much of the waveform the graph shows, in seconds (50 ms). */
export const WINDOW = DURATION / SLOWDOWN;

export const MIN_FREQUENCY = 100;
export const MAX_FREQUENCY = 1000;
export const FREQUENCY_STEP = 10;

/** How long an amplitude change takes to glide in, in sweep seconds. */
const AMPLITUDE_GLIDE = 0.04;

export type PureToneSettings = {
  /** In hertz. */
  frequency: number;

  /** From 0 (silent) to 1. */
  amplitude: number;
};

/** One stretch of the wave, from `time` until the next segment starts. */
export type Segment = {
  time: number;

  /** The wave's phase at `time`, in radians, so it carries on smoothly. */
  phase: number;

  frequency: number;

  /** The amplitude glides from `fromAmplitude` to `amplitude` over `glide` seconds. */
  fromAmplitude: number;
  amplitude: number;
  glide: number;
};

/** The wave from the start: one segment. */
export function startWave({ frequency, amplitude }: PureToneSettings): Segment[] {
  return [{ time: 0, phase: 0, frequency, fromAmplitude: amplitude, amplitude, glide: 0 }];
}

/** The wave, changed from `time` on. What's before `time` stays as it was. */
export function changeWave(wave: Segment[], time: number, settings: PureToneSettings): Segment[] {
  const previous = segmentAt(wave, time);
  return [
    ...wave.filter((segment) => segment.time < time),
    {
      time,
      phase: phaseAt(previous, time),
      frequency: settings.frequency,
      fromAmplitude: amplitudeAt(previous, time),
      amplitude: settings.amplitude,
      glide: AMPLITUDE_GLIDE,
    },
  ];
}

/** The wave's value at a sweep time, from −1 to 1. */
export function waveValue(wave: Segment[], time: number): number {
  const segment = segmentAt(wave, time);
  return amplitudeAt(segment, time) * Math.sin(phaseAt(segment, time));
}

function segmentAt(wave: Segment[], time: number): Segment {
  for (let i = wave.length - 1; i > 0; i--) {
    if (wave[i].time <= time) {
      return wave[i];
    }
  }
  return wave[0];
}

function phaseAt(segment: Segment, time: number): number {
  return segment.phase + (2 * Math.PI * segment.frequency * (time - segment.time)) / SLOWDOWN;
}

function amplitudeAt(segment: Segment, time: number): number {
  const progress = segment.glide > 0 ? Math.min(1, Math.max(0, (time - segment.time) / segment.glide)) : 1;
  return segment.fromAmplitude + (segment.amplitude - segment.fromAmplitude) * progress;
}

/** The demo's starting settings, from its embed URL: `frequency` (100–1000) and `amplitude` (0–100). */
export function settingsFromParams(params: URLSearchParams): PureToneSettings {
  const frequency = Number(params.get('frequency') ?? 100);
  const amplitude = Number(params.get('amplitude') ?? 50);

  return {
    frequency: Number.isFinite(frequency)
      ? Math.min(MAX_FREQUENCY, Math.max(MIN_FREQUENCY, Math.round(frequency / FREQUENCY_STEP) * FREQUENCY_STEP))
      : 100,
    amplitude: Number.isFinite(amplitude) ? Math.min(100, Math.max(0, Math.round(amplitude))) / 100 : 0.5,
  };
}
