/**
 * Tunes that the octave circle can play, to show a scale in real music: each
 * a short excerpt, written as the notes of our scale, played at the pitch of
 * the piece's key rather than the reader's base tone.
 *
 * Notes are named as in the story, a letter and an octave: with α1 as the
 * key's tonic, "ε1" is the note 408 cents above it, "α2" an octave up.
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

  /** In order. Each event sounds until the next one, or for `endBeat`, the last. */
  events: TuneEvent[];
  endBeat: number;
};

/**
 * Vince Guaraldi's "Linus and Lucy" (1964), in A♭ major: the right hand's
 * dyads from the pickup into the theme to its held chord, bars 5–8. They use
 * only A♭, B♭, C and E♭, from the A♭ major pentatonic. With α as A♭:
 * β is E♭, γ is B♭ and ε is C. Ties sound as one long note, not restruck.
 */
const LINUS_AND_LUCY: Tune = {
  name: 'Linus and Lucy',
  tonicFrequency: 207.65, // A♭3
  beatsPerMinute: 160,
  events: [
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
  endBeat: 15.5,
};

export const TUNES: Record<string, Tune> = {
  'linus-and-lucy': LINUS_AND_LUCY,
};

/** The tune to play, from `?tune=linus-and-lucy`, if there's one by that name. */
export function tuneFromParams(params: URLSearchParams): Tune | null {
  return TUNES[params.get('tune') ?? ''] ?? null;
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
  const [, letter, octave] = name.match(/^(\p{Script=Greek})(\d+)$/u) ?? [];
  const note = scale.find((candidate) => candidate.label === letter);
  return note ? { note, cents: note.cents + (Number(octave) - 1) * 1200 } : null;
}
