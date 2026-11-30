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
 * "Taps", the bugle call (1862), at ♩ = 40, sounding in B♭ as a B♭ bugle plays it. A
 * bugle can only play its harmonic series, and Taps uses the 3rd to 6th
 * harmonics: a major triad (here B♭, D, F, and F an octave up), from the
 * major pentatonic, which it shares with every bugle call. With α as B♭:
 * β is F and ε is D.
 *
 * Played in a straight 3/4, without the fermatas: each of its eight
 * three-note phrases ("Day is done", "gone the sun"…) is a bar, two quick
 * notes on the third beat leading to a note held on the first and second.
 */
const TAPS: Tune = {
  name: 'Taps',
  tonicFrequency: 233.08, // B♭3
  beatsPerMinute: 40,
  melody: [
    ...tapsPhrase(0, ['β1', 'β1', 'α2'], 'dotted'), // Day is done,
    ...tapsPhrase(1, ['β1', 'α2', 'ε2'], 'dotted'), // gone the sun,
    ...tapsPhrase(2, ['β1', 'α2', 'ε2']), // from the lake,
    ...tapsPhrase(3, ['β1', 'α2', 'ε2']), // from the hills,
    ...tapsPhrase(4, ['β1', 'α2', 'ε2']), // from the sky.
    ...tapsPhrase(5, ['α2', 'ε2', 'β2'], 'dotted'), // All is well,
    ...tapsPhrase(6, ['ε2', 'α2', 'β1']), // safely rest,
    ...tapsPhrase(7, ['β1', 'β1', 'α2'], 'dotted'), // God is nigh.
  ],
};

/**
 * One phrase of Taps, as one bar of 3/4: two pickup notes on the bar's
 * last beat (two eighths, or a dotted eighth and a sixteenth), then the
 * held note on the next bar's first beat.
 */
function tapsPhrase(index: number, [first, second, held]: string[], rhythm: 'even' | 'dotted' = 'even'): TuneEvent[] {
  const pickup = index * 3;
  return [
    { beat: pickup, notes: [first] },
    { beat: pickup + (rhythm === 'dotted' ? 0.75 : 0.5), notes: [second] },
    { beat: pickup + 1, notes: [held] },
  ];
}

export const TUNES: Record<string, Tune> = {
  'linus-and-lucy': LINUS_AND_LUCY,
  'amazing-grace': AMAZING_GRACE,
  taps: TAPS,
};

/**
 * The tunes to offer, one button each, from `?tune=linus-and-lucy` or a
 * comma-separated list, `?tune=linus-and-lucy,amazing-grace,taps`. Names
 * without a tune are skipped.
 */
export function tunesFromParams(params: URLSearchParams): Tune[] {
  return (params.get('tune') ?? '').split(',').flatMap((name) => TUNES[name.trim()] ?? []);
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
  const [, letter, octave] = name.match(/^(\p{Script=Greek})(-?\d+)$/u) ?? [];
  const note = scale.find((candidate) => candidate.label === letter);
  return note ? { note, cents: note.cents + (Number(octave) - 1) * 1200 } : null;
}
