/**
 * The scale generator's state and math, separate from its UI.
 *
 * The reader grows a scale one fifth at a time: each new note is a fifth
 * above the last, folded back into the octave. The circle shows the notes;
 * the table shows, for every size so far, how evenly they divide the octave:
 * one row per size, so it sits beside the circle.
 */

import { colorForCents } from '../../music/colors';
import { DEFAULT_BASE_FREQUENCY, ratioToCents } from '../../music/pitch';
import { gapStatistics, PERFECT_FIFTH, pythagoreanPitchClasses, type GapStatistics } from '../../music/pitchClasses';
import type { CircleNote } from '../views/OctaveCircle';
import { tunesFromParams, type Tune } from './tunes';

export const MIN_SIZE = 1;

/** 53 notes is the next very even stopping point after 12. */
export const MAX_SIZE = 53;

export const DEFAULT_SIZE = 12;

/** Which octave a note is played in, relative to the home octave (α1 = the base frequency). */
export type OctaveChoice = -1 | 0 | 1;

/**
 * Everything the embed URL sets, read once when the demo starts. Each comes
 * from its own function, below, which says what it does.
 */
export type ScaleGeneratorOptions = {
  /** How many notes it starts with, no more than `maxSize`. */
  size: number;
  maxSize: number;
  isFixed: boolean;
  tableKind: TableKind;
  /** With captions, the size buttons become a step-through from the starting size to max. */
  captions: string[] | null;
  hasModes: boolean;
  isPinned: boolean;
  turns: boolean;
  /** Whether there's a button to play the scale: not with `?scale=0`, e.g. when the demo plays a tune instead. */
  hasScaleButton: boolean;
  hasDiatonic: boolean;
  anchor: 'both' | 'fixed' | null;
  tunes: Tune[];
};

export function optionsFromParams(params: URLSearchParams): ScaleGeneratorOptions {
  const maxSize = maxSizeFromParams(params);
  const hasModes = modesFromParams(params);
  const hasDiatonic = hasModes && diatonicFromParams(params);

  return {
    size: Math.min(sizeFromParams(params), maxSize),
    maxSize,
    isFixed: isFixedFromParams(params),
    tableKind: tableFromParams(params),
    captions: captionsFromParams(params),
    hasModes,
    isPinned: hasModes && pinnedFromParams(params),
    turns: turnsFromParams(params),
    hasScaleButton: params.get('scale') !== '0',
    hasDiatonic,
    anchor: hasDiatonic ? anchorFromParams(params) : null,
    tunes: tunesFromParams(params),
  };
}

/**
 * Whether the embed URL fixes the scale at its size, `?fixed=1`: just the
 * circle, as a diagram, without the size buttons or the gaps table.
 */
export function isFixedFromParams(params: URLSearchParams): boolean {
  return params.get('fixed') === '1' || modesFromParams(params);
}

/**
 * Whether a fixed circle can turn to start on any of its notes, with a button
 * to play the scale from there (`?modes=1`). Implies `fixed`.
 */
export function modesFromParams(params: URLSearchParams): boolean {
  return params.get('modes') === '1';
}

/**
 * Whether, with modes, the scale always starts at the base tone (`?pinned=1`),
 * whichever note is at the top: the same starting pitch, a different scale.
 */
export function pinnedFromParams(params: URLSearchParams): boolean {
  return params.get('pinned') === '1';
}

/**
 * Our diatonic scale (α γ ε η β δ ζ, the Lydian mode), in chromatic steps up
 * from its first note: whole, whole, whole, half, whole, whole, half.
 */
export const LYDIAN_STEPS = [0, 2, 4, 6, 7, 9, 11, 12];

/**
 * Whether, with modes, the circle stays still (`?turn=0`): shifting moves
 * which note the scale starts on around the fixed circle, instead of turning
 * the circle to bring that note to the top. Then everything plays at its
 * real pitch, so a scale or tune from another note is truly transposed.
 */
export function turnsFromParams(params: URLSearchParams): boolean {
  return params.get('turn') !== '0';
}

/**
 * How, with the diatonic scale picked out, it shifts apart from the circle:
 *
 * - `?anchor=1`: two steppers. One turns the circle to put another chromatic
 *   note at the top, at the base tone; the other moves the diatonic scale's
 *   first note around the circle, which stays where it is.
 * - `?anchor=fixed`: only the second. The circle keeps its first note at the
 *   top, at the base tone, and the diatonic scale moves around it.
 *
 * Otherwise null: the diatonic scale starts at the top, and the circle turns.
 */
export function anchorFromParams(params: URLSearchParams): 'both' | 'fixed' | null {
  const value = params.get('anchor');
  return value === '1' ? 'both' : value === 'fixed' ? 'fixed' : null;
}

/**
 * Whether, with modes on the 12 chromatic notes, the circle picks out our
 * diatonic scale from whichever note is at the top (`?diatonic=lydian`):
 * its notes ringed, and a table of their gaps.
 */
export function diatonicFromParams(params: URLSearchParams): boolean {
  return params.get('diatonic') === 'lydian';
}

/**
 * A scale picked from the chromatic notes: the notes `steps` chromatic steps
 * up from one of them, in order of pitch, with their cents above it. With
 * Pythagorean tuning the chromatic steps aren't all the same size (90 or 114
 * cents), so each starting note gives its own mix of gaps.
 */
export function chromaticScaleFrom<T extends { cents: number }>(
  sortedNotes: T[],
  startIndex: number,
  steps: number[],
): { note: T; cents: number }[] {
  const start = sortedNotes[startIndex];
  return steps.map((step) => {
    const index = startIndex + step;
    const note = sortedNotes[index % sortedNotes.length];
    const octaves = Math.floor(index / sortedNotes.length);
    return { note, cents: note.cents + 1200 * octaves - start.cents };
  });
}

/**
 * The diatonic scale as Pythagorean tuning makes it from its own first note
 * (α γ ε η β δ ζ, then α an octave up), in cents above that note: what a
 * scale picked from the chromatic notes is compared with.
 */
export function pythagoreanDiatonicCents(): number[] {
  return [
    ...circleNotes(7)
      .map((note) => note.cents)
      .sort((a, b) => a - b),
    1200,
  ];
}

/**
 * Which note the circle starts on, from `?start=ε`, as its index among the
 * notes in order around the octave (α first). Default α.
 */
export function startIndexFromParams(params: URLSearchParams, notes: { label: string }[]): number {
  return Math.max(
    0,
    notes.findIndex((note) => note.label === params.get('start')?.trim()),
  );
}

/**
 * A scale played from one of its notes: each note in turn going up, ending on
 * the starting note an octave up. Cents are above α, and run past 1200 once
 * the scale passes α, so the notes keep rising.
 */
export function scaleFrom<T extends { cents: number }>(
  sortedNotes: T[],
  startIndex: number,
): (T & { cents: number })[] {
  const start = sortedNotes[startIndex];
  const rest = [...sortedNotes.slice(startIndex + 1), ...sortedNotes.slice(0, startIndex)];

  return [
    start,
    ...rest.map((note) => ({ ...note, cents: note.cents < start.cents ? note.cents + 1200 : note.cents })),
    { ...start, cents: start.cents + 1200 },
  ];
}

/**
 * The most notes the reader can grow the scale to, from `?max=3`, e.g. for
 * a short step-through from α to β to γ. Default 53.
 */
export function maxSizeFromParams(params: URLSearchParams): number {
  const max = Number(params.get('max'));
  return Number.isInteger(max) && max >= MIN_SIZE && max <= MAX_SIZE ? max : MAX_SIZE;
}

/**
 * The author's step captions, from `?captions=Start with α|Add 702 cents to α
 * to get β|…` (`|` between steps), or null. Captions turn the size buttons
 * into a step-through, like the number line's.
 */
export function captionsFromParams(params: URLSearchParams): string[] | null {
  return params.has('captions') ? (params.get('captions') ?? '').split('|').map((caption) => caption.trim()) : null;
}

/**
 * What a step of a step-through says: the author's caption, or else what the
 * step does, e.g. "Add 702 cents to β to get γ". Step 0 is the starting size.
 */
export function scaleStepCaption(captions: string[], startSize: number, step: number): string {
  const notes = circleNotes(startSize + step);
  const newest = notes.at(-1)!;
  const fallback =
    step === 0
      ? `Start with ${notes.map((note) => note.label).join(', ')}`
      : `Add ${Math.round(ratioToCents(PERFECT_FIFTH))} cents to ${notes.at(-2)!.label} to get ${newest.label}`;

  return captions[step] || fallback;
}

/**
 * Which table sits beside the circle: the gap statistics for every size so
 * far (the default), the notes and their cents with `?table=notes`, or none with
 * `?table=0`. A fixed-size diagram has none.
 */
export type TableKind = 'gaps' | 'notes' | null;

export function tableFromParams(params: URLSearchParams): TableKind {
  if (isFixedFromParams(params) || params.get('table') === '0') {
    return null;
  }
  return params.get('table') === 'notes' ? 'notes' : 'gaps';
}

/**
 * The notes table: the scale's notes in order around the octave, each with
 * its cents above α, e.g. α 0, γ 204, β 702. (The gaps are on the circle.)
 */
export function noteRows(size: number): { id: string; name: string; cents: number; color: CircleNote['color'] }[] {
  return [...circleNotes(size)]
    .sort((a, b) => a.cents - b.cents)
    .map((note) => ({ id: note.id, name: note.label, cents: note.cents, color: note.color }));
}

/**
 * Starting size from the embed URL: `?size=7` starts with seven notes.
 * Missing or invalid values fall back to 12.
 */
export function sizeFromParams(params: URLSearchParams): number {
  const size = Number(params.get('size'));
  return Number.isInteger(size) && size >= MIN_SIZE && size <= MAX_SIZE ? size : DEFAULT_SIZE;
}

/** The notes for a scale of `size`, ready for the octave circle. */
export function circleNotes(size: number): CircleNote[] {
  return pythagoreanPitchClasses(size).map((pitchClass) => ({
    id: pitchClass.id,
    label: pitchClass.name,
    cents: pitchClass.cents,
    color: colorForCents(pitchClass.cents),
  }));
}

/** Gap statistics for every scale size from 1 to `size`: one table row each. */
export function statisticsTable(size: number): { size: number; statistics: GapStatistics }[] {
  return Array.from({ length: size }, (_, i) => ({
    size: i + 1,
    statistics: gapStatistics(pythagoreanPitchClasses(i + 1)),
  }));
}

/** A note's frequency in the chosen octave. */
export function frequencyFor(cents: number, octave: OctaveChoice, baseFrequency = DEFAULT_BASE_FREQUENCY): number {
  return baseFrequency * 2 ** (cents / 1200 + octave);
}

/**
 * Which octave a click plays: Shift for one above, Ctrl/⌘ for one below,
 * both together for the home octave, otherwise the octave chosen on screen.
 * So every octave is playable from the keyboard, whatever's chosen.
 */
export function octaveFor(chosen: OctaveChoice, modifiers: { shift: boolean; down: boolean }): OctaveChoice {
  if (modifiers.shift && modifiers.down) return 0;
  if (modifiers.shift) return 1;
  if (modifiers.down) return -1;
  return chosen;
}

/** The keyboard shortcuts, for the octave control's tooltip and description. */
export const OCTAVE_SHORTCUTS =
  'Shortcuts when selecting a note: Shift for the octave above, Ctrl or ⌘ for below, both for home.';

export const OCTAVE_NAMES: Record<OctaveChoice, string> = { [-1]: 'Below', 0: 'Home', 1: 'Above' };
