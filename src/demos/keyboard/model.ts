/**
 * The keyboard demo's model: one octave of a piano keyboard, C to C, and the
 * two scales it plays: the diatonic scale on the white keys (C major), and
 * the chromatic scale on every key.
 *
 * Ported from the original uploaded HTML demo, which played the white keys.
 */

export type Key = {
  id: string;

  /** Its name, e.g. "C" or "C♯", and how many semitones it is above the first C. */
  name: string;
  semitone: number;

  isBlack: boolean;
};

/** C to C, an octave, in order of pitch. The last C is an octave above the first. */
export const KEYS: Key[] = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B', 'C'].map(
  (name, semitone) => ({
    id: semitone === 12 ? 'C-high' : name,
    name,
    semitone,
    isBlack: name.endsWith('♯'),
  }),
);

export const WHITE_KEYS = KEYS.filter((key) => !key.isBlack);
export const BLACK_KEYS = KEYS.filter((key) => key.isBlack);

/**
 * Where a black key's center sits, in white-key widths from the left edge.
 * Not quite on the line between two white keys, as on a real piano: the
 * pairs and the trio each spread a little apart.
 */
export function blackKeyCenter(key: Key): number {
  const offsets: Record<string, number> = { 'C♯': 0.9, 'D♯': 2.1, 'F♯': 3.88, 'G♯': 5, 'A♯': 6.12 };
  return offsets[key.name];
}

export type ScaleName = 'diatonic' | 'chromatic';

export const SCALES: Record<ScaleName, { keys: Key[]; label: string; noteMs: number }> = {
  diatonic: { keys: WHITE_KEYS, label: 'C major · white keys', noteMs: 480 },
  chromatic: { keys: KEYS, label: 'Chromatic · every key', noteMs: 320 },
};

/** Middle C, in hertz. */
const MIDDLE_C = 261.6256;

/** A key's frequency in equal temperament, from middle C. */
export function frequencyOf(key: Key): number {
  return MIDDLE_C * 2 ** (key.semitone / 12);
}

/** The scale from the embed URL: `scale=chromatic`, or the diatonic scale by default. */
export function scaleFromParams(params: URLSearchParams): ScaleName {
  return params.get('scale') === 'chromatic' ? 'chromatic' : 'diatonic';
}
