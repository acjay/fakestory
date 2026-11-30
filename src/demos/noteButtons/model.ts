/**
 * The note buttons' configuration, separate from their UI.
 *
 * Each button plays a note, or several notes together. The embed URL lists
 * them, by name and octave:
 *
 *   ?buttons=α1            one button: α1
 *   ?buttons=α1,γ1|α1,β1   two buttons, each playing two notes together
 *
 * `|` separates buttons; `,` joins the notes one button plays.
 */

import { colorForCents, type PitchColor } from '../../music/colors';
import { DEFAULT_BASE_FREQUENCY, ratioToCents } from '../../music/pitch';
import { noteCents, noteFrequency, noteLabel, noteRatio, parseNote, type Note } from '../../music/notes';

export type NoteButton = {
  /** E.g. "α1" or "α1 & γ1", which is also the button's identity. */
  label: string;

  notes: { name: string; note: Note; color: PitchColor }[];
};

/** Without parameters: one button for the base tone, α1. */
export const DEFAULT_BUTTONS = 'α1';

/** The buttons from the embed URL. Unknown note names are skipped, and so are buttons left empty. */
export function buttonsFromParams(params: URLSearchParams): NoteButton[] {
  const buttons = parseButtons(params.get('buttons') ?? '');
  return buttons.length > 0 ? buttons : parseButtons(DEFAULT_BUTTONS);
}

function parseButtons(text: string): NoteButton[] {
  return text
    .split('|')
    .map((group) =>
      group
        .split(',')
        .map((name) => parseNote(name.trim()))
        .filter((parsed): parsed is Note => parsed !== null)
        .map((parsed) => ({ name: noteLabel(parsed), note: parsed, color: colorForCents(parsed.pitchClass.cents) })),
    )
    .filter((notes) => notes.length > 0)
    .map((notes) => ({ label: notes.map((n) => n.name).join(' & '), notes }));
}

export function frequenciesOf(button: NoteButton, baseFrequency = DEFAULT_BASE_FREQUENCY): number[] {
  return button.notes.map((n) => noteFrequency(n.note, baseFrequency));
}

/** What's under each button's notes, from `?label=cents`: its hertz (default), or for several notes the span from lowest to highest in cents. */
export function labelKindFromParams(params: URLSearchParams): 'hertz' | 'cents' {
  return params.get('label') === 'cents' ? 'cents' : 'hertz';
}

/** How far the button's highest note is above its lowest, in cents. */
export function centsSpan(button: NoteButton): number {
  const cents = button.notes.map((n) => noteCents(n.note));
  return Math.max(...cents) - Math.min(...cents);
}

/**
 * Whether a button's span is the odd one out: a different size from most of
 * the buttons' (by more than a cent), like the one fifth among the chromatic
 * fifths that isn't perfect.
 */
export function isOddSpan(button: NoteButton, buttons: NoteButton[]): boolean {
  const spans = buttons.map(centsSpan);
  const span = centsSpan(button);
  const same = (a: number, b: number) => Math.abs(a - b) <= 1;
  const usual = spans.reduce((best, each) =>
    spans.filter((other) => same(other, each)).length > spans.filter((other) => same(other, best)).length ? each : best,
  );
  return spans.filter((other) => same(other, usual)).length > 1 && !same(span, usual);
}

/** "200 Hz", or "200 + 225 Hz" for notes played together. */
export function hertzLabel(button: NoteButton, baseFrequency = DEFAULT_BASE_FREQUENCY): string {
  const hertz = frequenciesOf(button, baseFrequency).map((frequency) => {
    const rounded = Math.round(frequency * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  });
  return `${hertz.join(' + ')} Hz`;
}

// --- Interval grid ---------------------------------------------------------

/**
 * A grid of every pair of notes, from `?grid=α,γ,ε,β,δ`: a row for each
 * first note and a column for each second note, each cell a button playing
 * the two together, labeled with the interval between them. The first note
 * is in the home octave and the second the next one up from it, so every
 * interval goes up, less than an octave; a note paired with itself plays its
 * octave. Null without `grid`.
 */
export function gridFromParams(params: URLSearchParams): Note[] | null {
  if (!params.has('grid')) {
    return null;
  }

  const notes = (params.get('grid') ?? '')
    .split(',')
    .map((name) => parseNote(`${name.trim()}1`))
    .filter((parsed): parsed is Note => parsed !== null);
  return notes.length > 0 ? notes : null;
}

export type GridCell = {
  button: NoteButton;

  /** The interval's size, from the first note up to the second. */
  cents: number;

  /** And as a frequency ratio, e.g. "3:2". */
  ratio: string;
};

/** The cell for a pair: the second note above the first, within an octave (or an octave, for a note with itself). */
export function gridCell(first: Note, second: Note): GridCell {
  const above = second.pitchClass.cents > first.pitchClass.cents ? second : { ...second, octave: second.octave + 1 };
  const notes = [first, above].map((parsed) => ({
    name: noteLabel(parsed),
    note: parsed,
    color: colorForCents(parsed.pitchClass.cents),
  }));

  const ratio = noteRatio(above) / noteRatio(first);
  return {
    button: { label: notes.map((n) => n.name).join(' & '), notes },
    cents: ratioToCents(ratio),
    ratio: ratioLabel(ratio),
  };
}

/** A ratio as the smallest whole numbers that make it, "3:2" for 1.5. Pythagorean ratios are exact fractions. */
export function ratioLabel(ratio: number): string {
  for (let denominator = 1; denominator <= 100_000; denominator++) {
    const numerator = Math.round(ratio * denominator);
    if (Math.abs(numerator / denominator - ratio) < 1e-9) {
      return `${numerator}:${denominator}`;
    }
  }
  return ratio.toFixed(4);
}
