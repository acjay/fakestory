/**
 * The standard letter names for the diatonic notes. The fifths make them
 * α, β, γ, … η; by convention, A is ε, the fifth of them, and the rest are
 * named alphabetically up from there, so α is F (see the story's "Snap back
 * to reality"). Only these seven have plain letters; the sharps and flats
 * beyond them come later.
 */

export const LETTER_NAMES: Record<string, string> = {
  α: 'F',
  β: 'C',
  γ: 'G',
  δ: 'D',
  ε: 'A',
  ζ: 'E',
  η: 'B',
};

/** A pitch class's standard letter, e.g. "C" for β, or null if it isn't one of the seven diatonic notes. */
export function letterName(pitchClassName: string): string | null {
  return LETTER_NAMES[pitchClassName] ?? null;
}
