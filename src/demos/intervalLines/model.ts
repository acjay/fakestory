/**
 * The interval lines' configuration, separate from their UI.
 *
 * A stack of number lines over the same notes, each highlighting one pair:
 *
 *   ?notes=α1,γ1,ε1,…   the notes every line shows, by name and octave
 *   ?pairs=α1,β1|β1,γ2  one line per pair, in this order
 *   ?names=standard     the notes by their letter names (α is F), rather than Greek letters
 *
 * Without parameters, it shows every ascending fifth among the seven notes:
 * α1 to η2, and one line for each fifth starting in the home octave.
 */

import { colorForCents, type PitchColor } from '../../music/colors';
import { letterName } from '../../music/letterNames';
import { ratioToCents } from '../../music/pitch';
import { noteCents, noteLabel, noteRatio, parseNote, type Note } from '../../music/notes';

export type LineNote = {
  /** E.g. "α1": the note's identity, whatever it's shown as. */
  name: string;

  /** What it's shown as: its name, or with standard names its letter, e.g. "F". */
  shown: string;

  note: Note;
  cents: number;
  color: PitchColor;
};

/** How the notes are named: by Greek letter and octave, or by their standard letters. */
export type Naming = 'greek' | 'standard';

/** `?names=standard` for the standard letter names; otherwise Greek letters. */
export function namingFromParams(params: URLSearchParams): Naming {
  return params.get('names') === 'standard' ? 'standard' : 'greek';
}

export type IntervalPair = {
  /** E.g. "α1 & β1", also its identity. */
  label: string;
  lower: LineNote;
  upper: LineNote;

  /** The interval's size, upper above lower. */
  cents: number;
};

/** The seven notes from α1 to η2, in pitch order: the home octave, and those that fifths from it reach. */
export const DEFAULT_NOTES = 'α1,γ1,ε1,η1,β1,δ1,ζ1,α2,γ2,ε2,η2';

/** The ascending fifth from each note of the home octave, from the lowest starting note up. */
export const DEFAULT_PAIRS = 'α1,β1|γ1,δ1|ε1,ζ1|η1,α2|β1,γ2|δ1,ε2|ζ1,η2';

export function notesFromParams(params: URLSearchParams): LineNote[] {
  const naming = namingFromParams(params);
  const notes = parseNotes(params.get('notes') ?? '', naming);
  return (notes.length > 0 ? notes : parseNotes(DEFAULT_NOTES, naming)).sort((a, b) => a.cents - b.cents);
}

export function pairsFromParams(params: URLSearchParams): IntervalPair[] {
  const naming = namingFromParams(params);
  const pairs = parsePairs(params.get('pairs') ?? '', naming);
  return pairs.length > 0 ? pairs : parsePairs(DEFAULT_PAIRS, naming);
}

function parseNotes(text: string, naming: Naming): LineNote[] {
  return text.split(',').flatMap((name) => {
    const parsed = parseNote(name.trim());
    return parsed ? [lineNote(parsed, naming)] : [];
  });
}

/** A note for the lines. With standard names, one without a plain letter (beyond the seven) keeps its Greek name. */
function lineNote(parsed: Note, naming: Naming): LineNote {
  const name = noteLabel(parsed);
  return {
    name,
    shown: (naming === 'standard' && letterName(parsed.pitchClass.name)) || name,
    note: parsed,
    cents: noteCents(parsed),
    color: colorForCents(parsed.pitchClass.cents),
  };
}

/** Pairs of two notes each; others are skipped. The lower note comes first, however they're written. */
function parsePairs(text: string, naming: Naming): IntervalPair[] {
  return text.split('|').flatMap((group) => {
    const notes = parseNotes(group, naming).sort((a, b) => a.cents - b.cents);
    if (notes.length !== 2) {
      return [];
    }

    const [lower, upper] = notes;
    return [
      {
        label: `${lower.name} & ${upper.name}`,
        lower,
        upper,
        cents: ratioToCents(noteRatio(upper.note) / noteRatio(lower.note)),
      },
    ];
  });
}

/**
 * Whether a pair's interval is the odd one out: a different size from most
 * of the others (by more than a cent), like the one fifth that isn't perfect.
 */
export function isOddSize(pair: IntervalPair, pairs: IntervalPair[]): boolean {
  const usual = mostCommonSize(pairs);
  return usual !== null && Math.abs(pair.cents - usual) > 1;
}

function mostCommonSize(pairs: IntervalPair[]): number | null {
  let best: { cents: number; count: number } | null = null;
  for (const pair of pairs) {
    const count = pairs.filter((other) => Math.abs(other.cents - pair.cents) <= 1).length;
    if (!best || count > best.count) {
      best = { cents: pair.cents, count };
    }
  }
  return best && best.count > 1 ? best.cents : null;
}
