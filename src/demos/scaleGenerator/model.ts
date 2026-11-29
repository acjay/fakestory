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

export const MIN_SIZE = 1;

/** 53 notes is the next very even stopping point after 12. */
export const MAX_SIZE = 53;

export const DEFAULT_SIZE = 12;

/** Which octave a note is played in, relative to the home octave (α1 = the base frequency). */
export type OctaveChoice = -1 | 0 | 1;

/**
 * Starting size from the embed URL: `?size=7` starts with seven notes.
 * Missing or invalid values fall back to 12.
 */
/**
 * Whether the embed URL fixes the scale at its size, `?fixed=1`: just the
 * circle, as a diagram, without the size buttons or the gaps table.
 */
export function isFixedFromParams(params: URLSearchParams): boolean {
  return params.get('fixed') === '1';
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
 * far (the default), the notes themselves with `?table=notes`, or none with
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
 * The notes table: the scale's notes in order around the home octave, each
 * with its cents and the gap up from the note before, closed by α2 an
 * octave up, e.g. α1 0, γ1 204 (+204), β1 702 (+498), α2 1200 (+498).
 */
export function noteRows(
  size: number,
): { id: string; name: string; cents: number; gap: number | null; color: CircleNote['color'] }[] {
  const sorted = [...circleNotes(size)].sort((a, b) => a.cents - b.cents);
  const rows = sorted.map((note, i) => ({
    id: note.id,
    name: `${note.label}1`,
    cents: note.cents,
    gap: i === 0 ? null : note.cents - sorted[i - 1].cents,
    color: note.color,
  }));

  const first = sorted[0];
  return [
    ...rows,
    {
      id: `${first.id}:octave`,
      name: `${first.label}2`,
      cents: 1200,
      gap: 1200 - sorted.at(-1)!.cents,
      color: first.color,
    },
  ];
}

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
