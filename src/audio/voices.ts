/**
 * Voices: what a note sounds like, as pure data and math.
 *
 * A voice is a recipe of harmonics (partials at whole-number multiples of
 * the fundamental) plus an envelope. The engine (engine.ts) turns this into
 * Web Audio nodes; keeping the math here makes it testable and lets graphs
 * draw exactly what the audio plays.
 */

/** The three classic harmonic recipes, named after the waveforms they build. */
export type HarmonicProfile = 'sawtooth' | 'square' | 'triangle';

/** How each recipe is described in controls. */
export const PROFILE_LABELS: Record<HarmonicProfile, string> = {
  sawtooth: 'All harmonics · 1/n',
  square: 'Odd only · 1/n',
  triangle: 'Odd only · 1/n²',
};

export type Voice =
  /** A sustained tone built from `partials` harmonics in a classic recipe. */
  | { kind: 'harmonic'; profile: HarmonicProfile; partials: number }
  /** A plucked, guitar-like tone that fades on its own (the Part 2 CodePen sound). */
  | { kind: 'pluck' }
  /** Any mix of harmonics, by amplitude (index 0 is the fundamental). Sustained, like `harmonic`. */
  | { kind: 'partials'; amplitudes: number[] }
  /**
   * Partials at any multiples of the frequency, not just whole ones, like a
   * bell or a struck metal bar. Always struck: each partial dies away at its
   * own rate (`decay`, a time constant in seconds).
   */
  | { kind: 'inharmonic'; partials: InharmonicPartial[] };

/** One partial of an inharmonic voice: its frequency as a multiple of the note's, its amplitude, and how fast it fades. */
export type InharmonicPartial = { ratio: number; amplitude: number; decay: number };

/**
 * The default voice: odd harmonics at 1/n (square-wave-like), 16 of them.
 * Readers can change it in the shared tone settings (toneSettings.ts).
 */
export const DEFAULT_VOICE: Voice = { kind: 'harmonic', profile: 'square', partials: 16 };

/** How long a pluck rings, in seconds. */
export const PLUCK_DURATION = 2.5;

const PLUCK_PARTIALS = 10;

/**
 * Highest partial frequency kept, in hertz. Partials above this are inaudible
 * to most people and, near half the sample rate, cause aliasing artifacts.
 */
export const MAX_PARTIAL_FREQUENCY = 16000;

/**
 * The amplitude of each harmonic, fundamental first: index 0 is harmonic 1.
 * Amplitudes can be negative (the triangle recipe alternates signs); that
 * changes the waveform's shape, not how it sounds.
 *
 * Harmonics above MAX_PARTIAL_FREQUENCY are set to zero.
 */
export function harmonicAmplitudes(voice: Voice, frequency: number): number[] {
  return partialsOf(voice, frequency).map((partial) => partial.amplitude);
}

/** A voice's partials' frequencies, as multiples of the note's: 1, 2, 3… for a harmonic voice. */
function partialRatios(voice: Voice, count: number): number[] {
  return voice.kind === 'inharmonic'
    ? voice.partials.map((partial) => partial.ratio)
    : Array.from({ length: count }, (_, i) => i + 1);
}

/** A voice's partials' amplitudes, before any are dropped for being too high. */
function rawAmplitudes(voice: Voice): number[] {
  switch (voice.kind) {
    case 'pluck':
      return pluckAmplitudes();
    case 'partials':
      return voice.amplitudes;
    case 'inharmonic':
      return voice.partials.map((partial) => partial.amplitude);
    case 'harmonic':
      return profileAmplitudes(voice.profile, voice.partials);
  }
}

/** The amplitudes of a classic recipe, fundamental first. */
export function profileAmplitudes(profile: HarmonicProfile, partials: number): number[] {
  return Array.from({ length: partials }, (_, i) => {
    const n = i + 1;
    const isOdd = n % 2 === 1;

    switch (profile) {
      // Every harmonic, falling off as 1/n.
      case 'sawtooth':
        return 1 / n;

      // Odd harmonics only, falling off as 1/n.
      case 'square':
        return isOdd ? 1 / n : 0;

      // Odd harmonics only, falling off faster (1/n²), alternating in sign.
      case 'triangle':
        return isOdd ? (n % 4 === 1 ? 1 : -1) / n ** 2 : 0;
    }
  });
}

/** The pluck's spectrum, from the original CodePen demos: 10 harmonics at 1/n^0.8. */
function pluckAmplitudes(): number[] {
  return Array.from({ length: PLUCK_PARTIALS }, (_, i) => (i + 1) ** -0.8);
}

// ---------------------------------------------------------------------------
// Loudness matching
//
// Ported from the harmonic tone chart demo. Tones with the same peak can
// sound very different in loudness: a square wave sits near its peak most of
// the time, a sawtooth only briefly. So instead of matching peaks, every
// sound is scaled to the same energy, weighted by how well we hear each
// frequency, then capped so its waveform can't peak high enough to distort.
// ---------------------------------------------------------------------------

/**
 * The weighted energy (RMS) every sound is scaled to. Set so the default
 * voice (odd harmonics at 1/n, 16 of them) at 200 Hz plays at the level it
 * always has.
 */
const TARGET_LOUDNESS = 0.0293;

/** The highest the combined waveform may reach, to leave headroom below 1. */
const MAX_PEAK = 0.9;

/**
 * One sine component of a sound: which partial (1 for the lowest), its
 * frequency, its amplitude, and how fast it dies away when struck (a time
 * constant, in seconds).
 */
export type Partial = { harmonic: number; frequency: number; amplitude: number; decay: number };

/**
 * How well we hear each frequency, as an amplitude factor: the standard
 * A-weighting curve (IEC 61672), 1 at 1 kHz. We hear low frequencies much
 * less well than mid ones (−19 dB at 100 Hz), so a tone with most of its
 * energy in a low fundamental needs more gain than a bright one with the
 * same energy spread up its harmonics. (A gentler curve, used before, left
 * fundamental-heavy tones too quiet beside bright ones.)
 */
export function hearingWeight(frequency: number): number {
  const f2 = frequency ** 2;
  const response =
    (12194 ** 2 * f2 ** 2) / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2));

  // +2 dB brings the curve to 1 at 1 kHz.
  return response * 10 ** (2 / 20);
}

/**
 * The gain to apply to a sound's partials, given at their raw amplitudes,
 * so it plays at the target loudness without distorting. Pass every partial
 * of every note sounding together, so a chord as a whole matches a single
 * note.
 *
 * For a struck sound, each partial's energy is averaged over its envelope
 * (higher harmonics fade sooner, so they contribute less), and the peak
 * allows for the strike's boost. Without this, a struck tone would play
 * quieter than a sustained one.
 */
export function loudnessScale(partials: Partial[], articulation: Articulation = 'sustain', duration = 1): number {
  const struck = articulation === 'struck';

  // A sine of amplitude a has mean power a²/2; weight each by audibility.
  const energy = partials.reduce((sum, { harmonic, frequency, amplitude, decay }) => {
    const envelopeEnergy = struck ? struckEnvelopeEnergy(harmonic, duration, decay) : 1;
    return sum + ((amplitude * hearingWeight(frequency)) ** 2 / 2) * envelopeEnergy;
  }, 0);

  // The worst case peak: every partial at its maximum at once.
  const worstPeak = partials.reduce((sum, { amplitude }) => sum + Math.abs(amplitude), 0) * (struck ? STRUCK.boost : 1);

  if (energy === 0) {
    return 0;
  }
  return Math.min(TARGET_LOUDNESS / Math.sqrt(energy), MAX_PEAK / worstPeak);
}

/** A voice's partials for one note, at raw amplitudes (before loudness scaling). */
export function partialsOf(voice: Voice, frequency: number): Partial[] {
  const amplitudes = rawAmplitudes(voice);
  const ratios = partialRatios(voice, amplitudes.length);

  return amplitudes.map((amplitude, i) => {
    const partialFrequency = ratios[i] * frequency;
    return {
      harmonic: i + 1,
      frequency: partialFrequency,
      // Too high to hear, or to play cleanly: silent.
      amplitude: partialFrequency > MAX_PARTIAL_FREQUENCY ? 0 : amplitude,
      decay: voice.kind === 'inharmonic' ? voice.partials[i].decay : struckDecayTime(i + 1),
    };
  });
}

// ---------------------------------------------------------------------------
// Envelopes: how a note's volume changes over time
// ---------------------------------------------------------------------------

/**
 * How a harmonic voice is played:
 * - `sustain`: steady, until stopped or for a duration. For playing
 *   continuously while the reader adjusts controls.
 * - `struck`: like a struck string or bell. A sharp attack, then each
 *   harmonic dies away at its own rate, higher ones faster. For one-off
 *   tones. (Ported from the original harmonic tone chart.)
 *
 * The pluck voice always uses its own envelope.
 */
export type Articulation = 'sustain' | 'struck';

/** The struck envelope's shape, from the original harmonic tone chart. Times in seconds. */
export const STRUCK = {
  /** Rise to the strike's peak. */
  attack: 0.003,

  /** The strike's peak, relative to the level the tone then settles at. */
  boost: 1.5,

  /** By this time, the strike has settled into the harmonic's decay. */
  settle: 0.04,

  /** Final fade to silence at the end of the duration. */
  release: 0.08,
};

/** Default length of a struck tone, in seconds. */
export const STRUCK_DURATION = 1;

/**
 * How quickly a harmonic dies away in a struck tone: its time constant, in
 * seconds. The fundamental lasts longest; higher harmonics fade sooner, so
 * the tone darkens as it rings.
 */
export function struckDecayTime(harmonic: number): number {
  return 1.1 / harmonic ** 0.72;
}

/**
 * A harmonic's level at time `t` (seconds) in a struck tone lasting
 * `duration`, relative to its amplitude: up to STRUCK.boost during the strike,
 * then decaying, then fading out. `tau` is how fast it decays (see
 * `struckDecayTime`); an inharmonic voice gives each partial its own.
 */
export function struckEnvelopeAt(
  harmonic: number,
  t: number,
  duration = STRUCK_DURATION,
  tau = struckDecayTime(harmonic),
): number {
  const { attack, boost, settle, release } = STRUCK;

  if (t <= 0 || t >= duration) {
    return 0;
  }

  // The strike: a fast rise, then an exponential fall onto the decay curve.
  if (t <= attack) {
    return (boost * t) / attack;
  }
  if (t <= settle) {
    const settled = Math.exp(-(settle - attack) / tau);
    return boost * (settled / boost) ** ((t - attack) / (settle - attack));
  }

  // The decay, then a linear fade to silence.
  if (t <= duration - release) {
    return Math.exp(-(t - attack) / tau);
  }
  return (Math.exp(-(duration - release - attack) / tau) * (duration - t)) / release;
}

/** The average of the struck envelope squared over its duration: how much energy it keeps. */
function struckEnvelopeEnergy(harmonic: number, duration: number, tau: number): number {
  const samples = 2000;
  let sum = 0;
  for (let i = 0; i < samples; i++) {
    sum += struckEnvelopeAt(harmonic, (duration * (i + 0.5)) / samples, duration, tau) ** 2;
  }
  return sum / samples;
}

/**
 * The volume envelope, in seconds and relative gain (1 = the note's level).
 *
 * - `sustain`: a quick fade in, then hold until stopped (or until `duration`
 *   ends), then a quick fade out. The fades prevent clicks.
 * - `pluck`: strikes, decays and fades away by itself over PLUCK_DURATION.
 * - `struck`: see `struckEnvelopeAt`; each harmonic has its own decay.
 */
export type Envelope =
  | { kind: 'sustain'; attack: number; release: number }
  | { kind: 'pluck'; attack: number; duration: number }
  | ({ kind: 'struck'; duration: number } & typeof STRUCK);

export function envelopeFor(voice: Voice, articulation: Articulation = 'sustain', duration?: number): Envelope {
  if (voice.kind === 'pluck') {
    return { kind: 'pluck', attack: 0.005, duration: PLUCK_DURATION };
  }
  if (articulation === 'struck' || voice.kind === 'inharmonic') {
    return { kind: 'struck', duration: duration ?? STRUCK_DURATION, ...STRUCK };
  }
  return { kind: 'sustain', attack: 0.01, release: 0.03 };
}
