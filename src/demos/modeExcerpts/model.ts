/**
 * The mode excerpts demo's model: short pieces of real music, each centered
 * on a different note of our diatonic scale, all transposed onto that one
 * scale (α to η, as in the story), so the reader hears how the same seven
 * notes sound from each of them.
 *
 * The excerpts come from excerpts.json (see README.md there for sources and
 * licenses): each a melody, its notes given by MIDI number and by their
 * degree from the piece's own tonic, e.g. "1", "b3" or "#4". The degree says
 * which note of the scale each one is; the MIDI number says which octave.
 */

import { colorForCents } from '../../music/colors';
import { noteFrequency, parseNote } from '../../music/notes';
import { pythagoreanPitchClasses } from '../../music/pitchClasses';
import type { CircleNote } from '../views/OctaveCircle';
import excerptData from './excerpts.json';
import { withExamples } from '../../regex';

/** The diatonic scale's seven notes, as the story generates them: α, then a fifth at a time. */
export const DIATONIC = pythagoreanPitchClasses(7);

/** The same seven, in order of pitch from α: α γ ε η β δ ζ. */
const ASCENDING = [...DIATONIC].sort((a, b) => a.cents - b.cents);

/** The scale on the octave circle, each note by its letter. */
export const CIRCLE_NOTES: CircleNote[] = DIATONIC.map((pitchClass) => ({
  id: pitchClass.name,
  label: pitchClass.name,
  cents: pitchClass.cents,
  color: colorForCents(pitchClass.cents),
}));

/** One note of an excerpt, on our scale. */
export type ExcerptNote = {
  /** When it starts and how long it lasts, in beats (quarter notes). */
  beat: number;
  beats: number;

  /** The note, as the story names it, e.g. "β2". */
  name: string;

  /** Its letter, e.g. "β", for the circle. */
  letter: string;
};

export type Excerpt = {
  /** The note it's centered on, e.g. "β": how the demo labels it. */
  start: string;

  /** The name of its mode, e.g. "Lydian": shown after the note. */
  mode: string;
  beatsPerMinute: number;
  melody: ExcerptNote[];

  /**
   * Its starting note, under the melody, so the ear hears that note as home:
   * held as a soft drone, or pulsed on each downbeat.
   */
  drone: string;

  /** When each bar starts, in beats: where a pulsed home note sounds. */
  downbeats: number[];

  /** How long it lasts, in beats. */
  length: number;
};

/** How the home note sounds under the melody: held, struck on each downbeat, or not at all. */
export type HomeNote = 'drone' | 'pulse' | 'off';

export const HOME_NOTES: { value: HomeNote; label: string }[] = [
  { value: 'drone', label: 'Drone' },
  { value: 'pulse', label: 'Pulse' },
  { value: 'off', label: 'Off' },
];

/** The home note from the URL: `home=drone` or `home=off`, or pulsed by default. */
export function homeNoteFromParams(params: URLSearchParams): HomeNote {
  const value = params.get('home');
  return value === 'drone' || value === 'off' ? value : 'pulse';
}

/**
 * An excerpt as stored: its notes as [onset, duration, MIDI number, degree],
 * its bar's length in beats, and any pickup before the first full bar.
 */
type StoredExcerpt = {
  start: string;
  /** Its mode, in lower case, e.g. "lydian". */
  mode: string;
  tempo: number;
  bar: number;
  pickup: number;
  notes: [number, number, number, string][];
};

/** A degree's number, after any accidental. */
const DEGREE = withExamples(/(?<number>[1-7])$/, {
  matches: { '1': { number: '1' }, b3: { number: '3' }, '#4': { number: '4' } },
  rejects: ['chromatic:', '8'],
});

/** Where the melodies sit: their middle note near this many cents above α1, about α2 to α3. */
const MELODY_CENTER = 1800;

/** Every excerpt, in the order of their starting notes' letters, α to η. */
export const EXCERPTS: Excerpt[] = (excerptData as unknown as StoredExcerpt[])
  .map(toScale)
  .sort((a, b) => letterIndex(a.start) - letterIndex(b.start));

/**
 * An excerpt on our scale: each note becomes the scale's note that many
 * degrees above the starting note, in the octave nearest its own pitch, and
 * the whole melody then moves by octaves to sit in one comfortable range.
 */
export function toScale({ start, mode, tempo, bar, pickup, notes }: StoredExcerpt): Excerpt {
  const startIndex = ASCENDING.findIndex((pitchClass) => pitchClass.name === start);

  // A note on the tonic, to measure every other note's pitch from.
  const tonicMidi = notes.find(([, , , degree]) => degreeNumber(degree) === 1)![2];
  const tonicCents = ASCENDING[startIndex].cents;

  // Each note's cents above α1: its letter's place in the octave, in the octave closest to
  // where it would be if the tonic were at its place in octave 1.
  const placed = notes.map(([beat, beats, midi, degree]) => {
    const pitchClass = ASCENDING[(startIndex + degreeNumber(degree) - 1) % 7];
    const roughCents = tonicCents + (midi - tonicMidi) * 100;
    const octave = Math.round((roughCents - pitchClass.cents) / 1200);
    return { beat, beats, letter: pitchClass.name, cents: pitchClass.cents + octave * 1200 };
  });

  // Then up or down whole octaves, so the melody's middle sits near MELODY_CENTER.
  const middle = [...placed].sort((a, b) => a.cents - b.cents)[Math.floor(placed.length / 2)].cents;
  const shift = Math.round((MELODY_CENTER - middle) / 1200) * 1200;
  const melody = placed.map(({ beat, beats, letter, cents }) => ({
    beat,
    beats,
    letter,
    name: noteName(letter, cents + shift),
  }));

  // The drone: the starting note at or just under the melody's lowest note.
  const lowest = Math.min(...placed.map((note) => note.cents + shift));
  const droneCents = tonicCents + Math.floor((lowest - tonicCents) / 1200) * 1200;

  // Each full bar's first beat, after any pickup.
  const length = Math.max(...melody.map((note) => note.beat + note.beats));
  const downbeats = Array.from({ length: Math.ceil((length - pickup) / bar) }, (_, index) => pickup + index * bar);

  return {
    start,
    mode: mode[0].toUpperCase() + mode.slice(1),
    beatsPerMinute: tempo,
    melody,
    drone: noteName(start, droneCents),
    downbeats,
    length,
  };
}

/** A note's frequency at the reader's base tone. */
export function frequencyOf(name: string, baseFrequency: number): number {
  return noteFrequency(parseNote(name)!, baseFrequency);
}

/** Which excerpts to offer, from `start=β,δ`: by default, all of them. */
export function excerptsFromParams(params: URLSearchParams): Excerpt[] {
  const starts = (params.get('start') ?? '')
    .split(',')
    .map((each) => each.trim())
    .filter(Boolean);
  const chosen = EXCERPTS.filter((excerpt) => starts.includes(excerpt.start));
  return chosen.length > 0 ? chosen : EXCERPTS;
}

/** "b3", "#4" or "1" → 3, 4 or 1: which degree of the scale, whatever the accidental. */
function degreeNumber(degree: string): number {
  return Number(degree.match(DEGREE)?.groups?.number);
}

/** A letter's place in the alphabet, α first. */
function letterIndex(letter: string): number {
  return DIATONIC.findIndex((pitchClass) => pitchClass.name === letter);
}

/** "β" and 1902 cents above α1 → "β2". */
function noteName(letter: string, cents: number): string {
  return `${letter}${Math.floor(cents / 1200) + 1}`;
}
