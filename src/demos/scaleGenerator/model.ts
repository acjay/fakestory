/**
 * The scale generator's state and math, separate from its UI.
 *
 * The reader grows a scale one fifth at a time: each new note is a fifth
 * above the last, folded back into the octave. The circle shows the notes;
 * the table shows, for every size so far, how evenly they divide the octave:
 * one row per size, so it sits beside the circle.
 */

import { colorForCents } from '../../music/colors';
import { DEFAULT_BASE_FREQUENCY } from '../../music/pitch';
import { gapStatistics, pythagoreanPitchClasses, type GapStatistics } from '../../music/pitchClasses';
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

/** Whether to show the gaps table: not with `?table=0`, nor for a fixed-size diagram. */
export function showsTableFromParams(params: URLSearchParams): boolean {
  return params.get('table') !== '0' && !isFixedFromParams(params);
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
