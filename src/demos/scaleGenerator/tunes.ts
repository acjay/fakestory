/**
 * Tunes that the octave circle can play, to show a scale in real music: each
 * a short excerpt, written as the notes of our scale, played at the pitch of
 * the piece's key rather than the reader's base tone.
 *
 * Notes are named as in the story, a letter and an octave: with α1 as the
 * key's tonic, "ε1" is the note 408 cents above it, "α2" an octave up, and
 * "α-1" two octaves down.
 *
 * A tune has a melody, and optionally a bass part played along with it. The
 * circle lights up the melody's notes, and rings the bass's.
 */

import { withExamples } from '../../regex';

export type TuneEvent = {
  /** When the notes are struck, in beats from the start of the excerpt. */
  beat: number;

  /** The notes struck together, e.g. a dyad. */
  notes: string[];
};

export type Tune = {
  /** Its name, for the play button: "Play Linus and Lucy". */
  name: string;

  /** The pitch of α1, the key's tonic, in hertz. */
  tonicFrequency: number;

  /**
   * For a tune in the diatonic scale: which of its degrees (0 to 6, from α)
   * is the tune's key note, e.g. 4, β, for one in the major scale. With it,
   * a demo that picks the diatonic scale from another note can play the
   * tune in that version of the scale, from its own 5th note.
   */
  keyDegree?: number;

  beatsPerMinute: number;

  /** In order. Each sounds until the next one in its part. */
  melody: TuneEvent[];
  bass?: TuneEvent[];
};

/**
 * Vince Guaraldi's "Linus and Lucy" (1964), in A♭ major: the theme's first
 * phrase, bars 5–8, from the pickup to its held chord. The right hand's
 * dyads use only A♭, B♭, C and E♭, and the left hand's ostinato only A♭,
 * E♭ and F: all from the A♭ major pentatonic. With α as A♭: β is E♭, γ is
 * B♭, δ is F and ε is C. Ties sound as one long note, not restruck.
 */
const LINUS_AND_LUCY: Tune = {
  name: 'Linus and Lucy',
  tonicFrequency: 207.65, // A♭3
  beatsPerMinute: 140,
  melody: [
    // Pickup (C–A♭), tied into bar 5.
    { beat: 0, notes: ['ε1', 'α2'] },

    // Bar 5.
    { beat: 1, notes: ['β1', 'γ2'] },
    { beat: 1.5, notes: ['α2', 'ε2'] },
    { beat: 2.5, notes: ['α2', 'ε2'] },
    { beat: 3, notes: ['β1', 'γ2'] },
    { beat: 3.5, notes: ['ε1', 'α2'] },

    // Bar 6: E♭–B♭, then C–A♭ held across the bar, then C–A♭ tied into bar 7.
    { beat: 4.5, notes: ['β1', 'γ2'] },
    { beat: 6, notes: ['ε1', 'α2'] },
    { beat: 8, notes: ['ε1', 'α2'] },

    // Bar 7, ending on A♭–C, held through bar 8.
    { beat: 9, notes: ['β1', 'γ2'] },
    { beat: 9.5, notes: ['α2', 'ε2'] },
    { beat: 10.5, notes: ['α2', 'ε2'] },
  ],

  // The left hand's ostinato: the pickup's low A♭, tied into bar 5, then
  // bars 5–8 alternating its two shapes, ending on the low A♭ that ties
  // into the repeat.
  bass: [
    { beat: 0, notes: ['α-1'] },
    ...ostinatoBar(0.5, 'α0'),
    ...ostinatoBar(4.5, 'δ-1'),
    ...ostinatoBar(8.5, 'α0'),
    ...ostinatoBar(12.5, 'δ-1'),
  ],
};

/**
 * One bar of the Linus and Lucy ostinato, from its first beat: low A♭ (tied
 * over from the bar before, so not struck again), E♭, the top note (A♭, or F
 * in every other bar), low A♭, E♭, the top note again, held, and low A♭
 * tied into the next bar.
 */
function ostinatoBar(start: number, top: string): TuneEvent[] {
  const shape: [number, string][] = [
    [0.5, 'β-1'],
    [1, top],
    [1.5, 'α-1'],
    [2, 'β-1'],
    [2.5, top],
    [3.5, 'α-1'],
  ];
  return shape.map(([beat, note]) => ({ beat: start + beat, notes: [note] }));
}

/**
 * "Amazing Grace", to the tune "New Britain" (1829), in G major, 3/4 time:
 * its first phrase, "Amazing grace, how sweet the sound, that saved a wretch
 * like me". It uses all five notes of the G major pentatonic, G A B D E, and
 * nothing else. With α as G: β is D, γ is A, δ is E and ε is B.
 */
const AMAZING_GRACE: Tune = {
  name: 'Amazing Grace',
  tonicFrequency: 196, // G3
  beatsPerMinute: 84,
  melody: [
    { beat: 0, notes: ['β1'] }, // A-
    { beat: 1, notes: ['α2'] }, // maz-
    { beat: 3, notes: ['ε2'] }, // ing
    { beat: 3.5, notes: ['α2'] },
    { beat: 4, notes: ['ε2'] }, // grace,
    { beat: 6, notes: ['γ2'] }, // how
    { beat: 7, notes: ['α2'] }, // sweet
    { beat: 9, notes: ['δ1'] }, // the
    { beat: 10, notes: ['β1'] }, // sound,
    { beat: 12, notes: ['β1'] }, // that
    { beat: 13, notes: ['α2'] }, // saved
    { beat: 15, notes: ['ε2'] }, // a
    { beat: 15.5, notes: ['α2'] },
    { beat: 16, notes: ['ε2'] }, // wretch
    { beat: 18, notes: ['γ2'] }, // like
    { beat: 19, notes: ['β2'] }, // me.
  ],
};

/**
 * "Taps", the bugle call (1862), at ♩ = 80, sounding in B♭ as a B♭ bugle
 * plays it. A bugle can only play its harmonic series, and Taps uses the 3rd
 * to 6th harmonics: a major triad (here B♭, D, F, and F an octave up), from
 * the major pentatonic, which it shares with every bugle call. With α as B♭:
 * β is F and ε is D. In 4/4 as written, but without the fermatas, so the
 * held notes keep strict time.
 */
const TAPS: Tune = {
  name: 'Taps',
  tonicFrequency: 233.08, // B♭3
  beatsPerMinute: 80,
  melody: [
    // Day is done,
    { beat: 0, notes: ['β1'] },
    { beat: 0.75, notes: ['β1'] },
    { beat: 1, notes: ['α2'] },

    // gone the sun,
    { beat: 4, notes: ['β1'] },
    { beat: 4.75, notes: ['α2'] },
    { beat: 5, notes: ['ε2'] },

    // from the lake, from the hills, from the sky.
    { beat: 8, notes: ['β1'] },
    { beat: 8.5, notes: ['α2'] },
    { beat: 9, notes: ['ε2'] },
    { beat: 10, notes: ['β1'] },
    { beat: 10.5, notes: ['α2'] },
    { beat: 11, notes: ['ε2'] },
    { beat: 12, notes: ['β1'] },
    { beat: 12.5, notes: ['α2'] },
    { beat: 13, notes: ['ε2'] },

    // All is well, safely rest,
    { beat: 16, notes: ['α2'] },
    { beat: 16.75, notes: ['ε2'] },
    { beat: 17, notes: ['β2'] },
    { beat: 19, notes: ['ε2'] },
    { beat: 20, notes: ['α2'] },
    { beat: 21, notes: ['β1'] },

    // God is nigh.
    { beat: 24, notes: ['β1'] },
    { beat: 24.75, notes: ['β1'] },
    { beat: 25, notes: ['α2'] },
  ],
};

/**
 * "Joy to the World" (Lowell Mason, 1839, after Handel), its first line,
 * "Joy to the world, the Lord is come": the major scale, walking down from C
 * to C, so it uses all seven diatonic notes. In C major, with α as F3, as in
 * the story's naming: C is β, B η, A ε, G γ, F α, E ζ and D δ.
 */
const JOY_TO_THE_WORLD: Tune = {
  name: 'Joy to the World',
  keyDegree: 4, // C, β: the 5th note of our diatonic scale
  tonicFrequency: 174.61, // F3
  beatsPerMinute: 96,
  melody: [
    { beat: 0, notes: ['β2'] }, // Joy
    { beat: 1, notes: ['η2'] }, // to
    { beat: 1.75, notes: ['ε2'] }, // the
    { beat: 2, notes: ['γ2'] }, // world,
    { beat: 3.5, notes: ['α2'] }, // the
    { beat: 4, notes: ['ζ1'] }, // Lord
    { beat: 5, notes: ['δ1'] }, // is
    { beat: 6, notes: ['β1'] }, // come!
  ],
};

export const TUNES: Record<string, Tune> = {
  'linus-and-lucy': LINUS_AND_LUCY,
  'amazing-grace': AMAZING_GRACE,
  taps: TAPS,
  'joy-to-the-world': JOY_TO_THE_WORLD,
};

/**
 * The tunes to offer, one button each, from `?tune=linus-and-lucy` or a
 * comma-separated list, `?tune=linus-and-lucy,amazing-grace,taps`. Names
 * without a tune are skipped.
 */
export function tunesFromParams(params: URLSearchParams): Tune[] {
  return (params.get('tune') ?? '').split(',').flatMap((name) => TUNES[name.trim()] ?? []);
}

/** Our diatonic scale's letters, in order of pitch from α: its degrees, 0 to 6. */
const DIATONIC_DEGREES = ['α', 'γ', 'ε', 'η', 'β', 'δ', 'ζ'];

/** A note's name: its Greek letter, then its octave. */
const NOTE_NAME = withExamples(/^(?<letter>\p{Script=Greek})(?<octave>-?\d+)$/u, {
  matches: { ε2: { letter: 'ε', octave: '2' }, 'α-1': { letter: 'α', octave: '-1' } },
  rejects: ['ε', 'E2', 'ε2,'],
});

/**
 * A note of a tune, moved into another version of the diatonic scale: the
 * same scale degree and octave (counting from α1, as the tune is written),
 * in `scale`, the diatonic scale picked out from another starting note
 * (its 8 notes with their cents above that note).
 *
 * Its cents (above α1, as a tune's are) are kept relative to where the
 * tune's own key note, `keyDegree`, falls, so the key note sounds where it
 * always does and only the tuning around it changes. Or, given
 * `transposedFrom`, the cents of the scale's first note above α1, the tune is
 * truly transposed: every note at its own pitch in that scale. Null for a
 * note outside the diatonic scale.
 */
export function tuneNoteInScale<T>(
  name: string,
  scale: { note: T; cents: number }[],
  normalScale: number[],
  keyDegree: number,
  { transposedFrom = null }: { transposedFrom?: number | null } = {},
): { note: T; cents: number } | null {
  const { letter, octave } = name.match(NOTE_NAME)?.groups ?? {};
  const degree = DIATONIC_DEGREES.indexOf(letter);
  if (degree === -1) {
    return null;
  }

  const octaves = Number(octave) - 1;
  const cents =
    transposedFrom !== null
      ? transposedFrom + scale[degree].cents + 1200 * octaves
      : scale[degree].cents - scale[keyDegree].cents + normalScale[keyDegree] + 1200 * octaves;
  return { note: scale[degree].note, cents };
}

/**
 * A note of a tune, as the circle note it highlights (its letter) and its
 * cents above α1, e.g. "ε2" → ε, 408 + 1200. Null if the scale doesn't have
 * that letter.
 */
export function tuneNote<T extends { label: string; cents: number }>(
  name: string,
  scale: T[],
): { note: T; cents: number } | null {
  const { letter, octave } = name.match(NOTE_NAME)?.groups ?? {};
  const note = scale.find((candidate) => candidate.label === letter);
  return note ? { note, cents: note.cents + (Number(octave) - 1) * 1200 } : null;
}

/**
 * A note of a tune, moved into a mode of its scale: the same scale degree
 * and octave, counting from the mode's first note instead of from α. The
 * tune keeps its rhythm and its contour by degree, but takes on the mode's
 * gaps, e.g. Amazing Grace, written in α's pentatonic scale, in β's.
 *
 * `scale` is the tune's own scale in order of pitch from α (its degrees,
 * from 0), and `mode` the same notes from the mode's first note, with their
 * cents above α (see `scaleFrom`). The mode's first note sounds where α does,
 * or with `transposedFrom`, that many cents above it. Null for a note
 * outside the scale.
 */
export function tuneNoteInMode<T extends { label: string; cents: number }>(
  name: string,
  scale: T[],
  mode: T[],
  { transposedFrom = 0 }: { transposedFrom?: number } = {},
): { note: T; cents: number } | null {
  const { letter, octave } = name.match(NOTE_NAME)?.groups ?? {};
  const degree = scale.findIndex((note) => note.label === letter);
  if (degree === -1) {
    return null;
  }

  const note = mode[degree];
  const aboveFirst = note.cents - mode[0].cents;
  return { note, cents: transposedFrom + aboveFirst + (Number(octave) - 1) * 1200 };
}
