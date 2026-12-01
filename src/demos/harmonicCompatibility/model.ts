/**
 * The harmonic compatibility demo's model: two harmonic tones, a root and a
 * second note at some multiple of it, and which of their harmonics land on
 * the same frequency. Ratios of small whole numbers line many of them up.
 *
 * Ported from the original uploaded HTML demo.
 */

import { profileAmplitudes, type HarmonicProfile } from '../../audio/voices';

export const HARMONICS = 16;

export const MIN_ROOT = 80;
export const MAX_ROOT = 400;
export const MIN_RATIO = 0.5;
export const MAX_RATIO = 3;

/** Ratios to try, as the second note's frequency over the root's. */
export const PRESETS = [
  { label: '2:1', ratio: 2 },
  { label: '3:2', ratio: 3 / 2 },
  { label: '4:3', ratio: 4 / 3 },
  { label: '5:4', ratio: 5 / 4 },
  { label: '6:5', ratio: 6 / 5 },
  { label: '7:6', ratio: 7 / 6 },
];

export type Note = 'root' | 'second';

export type CompatibilitySettings = {
  /** The root's fundamental, in hertz. */
  root: number;

  /** The second note's fundamental over the root's. */
  ratio: number;

  profiles: Record<Note, HarmonicProfile>;
};

/** One harmonic of a note: which one, its frequency, and its amplitude (which may be negative). */
export type Harmonic = { note: Note; n: number; frequency: number; amplitude: number };

export function fundamental(settings: CompatibilitySettings, note: Note): number {
  return note === 'root' ? settings.root : settings.root * settings.ratio;
}

/** A note's sounding harmonics, 1–16 (a profile can leave some out). */
export function harmonicsOf(settings: CompatibilitySettings, note: Note): Harmonic[] {
  const base = fundamental(settings, note);
  return profileAmplitudes(settings.profiles[note], HARMONICS)
    .map((amplitude, i) => ({ note, n: i + 1, frequency: base * (i + 1), amplitude }))
    .filter((harmonic) => harmonic.amplitude !== 0);
}

/** The pairs of harmonics, one from each note, at the same frequency. */
export function sharedFrequencies(settings: CompatibilitySettings): { root: Harmonic; second: Harmonic }[] {
  const seconds = harmonicsOf(settings, 'second');
  return harmonicsOf(settings, 'root').flatMap((root) =>
    seconds
      .filter(
        (second) => Math.abs(root.frequency - second.frequency) < 1e-7 * Math.max(root.frequency, second.frequency),
      )
      .map((second) => ({ root, second })),
  );
}

/** The preset a ratio matches, if any. */
export function activePreset(ratio: number): string | undefined {
  return PRESETS.find((preset) => Math.abs(preset.ratio - ratio) < 1e-9)?.label;
}

export function clampRoot(root: number): number {
  return Math.round(Math.min(MAX_ROOT, Math.max(MIN_ROOT, root)));
}

export function clampRatio(ratio: number): number {
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio));
}

const PROFILES: HarmonicProfile[] = ['sawtooth', 'square', 'triangle'];

/**
 * The demo's starting settings, from its embed URL: `root` (80–400 Hz),
 * `ratio` (a number, e.g. 1.5, or a ratio, e.g. 3:2), and the two notes'
 * `profile` and `profile2`. Defaults: 100 Hz, 3:2, all harmonics.
 */
export function settingsFromParams(params: URLSearchParams): CompatibilitySettings {
  const root = Number(params.get('root') ?? 100);
  const ratio = parseRatio(params.get('ratio'));
  const profile = (name: string) => {
    const value = params.get(name);
    return PROFILES.find((each) => each === value) ?? 'sawtooth';
  };

  return {
    root: Number.isFinite(root) ? clampRoot(root) : 100,
    ratio: ratio === null ? 1.5 : clampRatio(ratio),
    profiles: { root: profile('profile'), second: profile('profile2') },
  };
}

function parseRatio(value: string | null): number | null {
  if (!value) {
    return null;
  }
  const [top, bottom] = value.split(':').map(Number);
  const ratio = bottom === undefined ? top : top / bottom;
  return Number.isFinite(ratio) && ratio > 0 ? ratio : null;
}

/** A frequency for display: whole hertz, or two decimals where it isn't whole. */
export function formatHertz(frequency: number): string {
  return Number.isInteger(Math.round(frequency * 100) / 100)
    ? Math.round(frequency).toLocaleString('en-US')
    : frequency.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
