/**
 * A pitch distance in the story's text, e.g. "702 cents", in the reader's
 * units (see pitchUnits.ts). Both are in the page, and the stylesheet shows
 * the chosen one, so a page drawn ahead of time is right from the start and
 * switching units is instant.
 */

export function PitchDistance({ inCents, inOctaves }: { inCents: string; inOctaves: string }) {
  return (
    <span className="pitch-distance">
      <span className="pitch-in-octaves">{inOctaves}</span>
      <span className="pitch-in-cents">{inCents}</span>
    </span>
  );
}
