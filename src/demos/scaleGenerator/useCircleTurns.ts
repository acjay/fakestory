/**
 * The scale generator's circle in modes (see ScaleGeneratorDemo): which note
 * the scale starts on, and the turn that brings it to the top. The circle's
 * rotation only ever adds up (or down), so going round past α it keeps
 * turning the same way instead of spinning back. With turn=0, the circle
 * stays still and only the scale's notes move round it.
 *
 * With the diatonic scale picked out, its rings, around its notes, slide
 * from the old scale's notes to the new one's alongside the turn. With an
 * anchor, which chromatic note is at the top, at the base tone, shifts on
 * its own, apart from where the diatonic scale starts.
 *
 * Places round the circle are in cents, counting on round it rather than
 * wrapping, so things slide the short way.
 */

import { useState } from 'react';

import { useSlide } from '../useSlide';
import { chromaticScaleFrom, LYDIAN_STEPS } from './model';

/** How long the circle takes to turn to the next starting note. */
const TURN_MS = 600;

type Note = { cents: number };
type Direction = 1 | -1;

export function useCircleTurns<T extends Note>({
  aroundOctave,
  startFrom,
  turns,
  hasDiatonic,
}: {
  /** The circle's notes, in order round the octave. */
  aroundOctave: T[];
  /** Where the scale starts, at first: its note's index in `aroundOctave`. */
  startFrom: () => number;
  /** Whether the circle turns to bring the starting note to the top. */
  turns: boolean;
  /** Whether the diatonic scale is picked out from the starting note. */
  hasDiatonic: boolean;
}) {
  const count = aroundOctave.length;
  const wrap = (index: number) => (index + count) % count;

  // Which note the scale starts on, and the turn that brings it to the top.
  const [startIndex, setStartIndex] = useState(startFrom);
  const [turn, setTurn] = useState(() => ({ count: 0, from: 0, to: aroundOctave[startIndex]?.cents ?? 0 }));
  const turnProgress = useSlide(turn.count, turn.count > 0, TURN_MS);
  const rotation = turns ? turn.from + (turn.to - turn.from) * turnProgress : 0;

  // The diatonic scale, if it's picked out, from the starting note.
  const diatonicScale = hasDiatonic ? chromaticScaleFrom(aroundOctave, startIndex, LYDIAN_STEPS) : null;

  // With an anchor: the chromatic note at the top, and where the diatonic scale's first note is.
  const [anchorIndex, setAnchorIndex] = useState(startIndex);
  const [diatonicPlace, setDiatonicPlace] = useState(() => aroundOctave[startIndex]?.cents ?? 0);

  // The diatonic scale's rings (the first solid, the rest dashed), sliding as the circle turns.
  const ringTargets = (startCents: number, scale: { cents: number }[]) =>
    scale.slice(0, -1).map((step) => startCents + step.cents);
  const [ringMove, setRingMove] = useState(() => {
    const places = diatonicScale ? ringTargets(aroundOctave[startIndex].cents, diatonicScale) : [];
    return { from: places, to: places };
  });
  const ringPlaces = ringMove.to.map((to, k) => ringMove.from[k] + (to - ringMove.from[k]) * turnProgress);

  /** The note one on from another (or back). */
  const noteAt = (direction: Direction, from = startIndex) => aroundOctave[wrap(from + direction)];

  /** How far round the circle the next note is from one, going one way (in cents, 1 to 1200). */
  const gapTo = (from: number, direction: Direction) =>
    (direction * (aroundOctave[wrap(from + direction)].cents - aroundOctave[from].cents) + 1200) % 1200 || 1200;

  /** With an anchor, cents above the note at the top: where a note sounds, the top at the base tone. */
  const aboveTop = (cents: number) => (((cents - aroundOctave[anchorIndex].cents) % 1200) + 1200) % 1200;

  /** Turning on to the next turn's end, from wherever it's got to, with the rings sliding to `rings`. */
  const turnTo = (to: number, rings: number[]) => {
    setTurn({ count: turn.count + 1, from: rotation, to });
    setRingMove({ from: ringPlaces, to: rings });
  };

  /** The diatonic scale's first note one note on (or back), where it is round the circle, and its rings' places. */
  const diatonicStep = (direction: Direction) => {
    const start = wrap(startIndex + direction);
    const place = diatonicPlace + direction * gapTo(startIndex, direction);
    return { start, place, rings: ringTargets(place, chromaticScaleFrom(aroundOctave, start, LYDIAN_STEPS)) };
  };

  /** Turn the circle one note on (+1, clockwise, up) or back (-1), to start on the note now at the top. */
  function shiftStart(direction: Direction): T {
    const next = wrap(startIndex + direction);
    const to = turn.to + direction * gapTo(startIndex, direction);

    setStartIndex(next);
    turnTo(to, hasDiatonic ? ringTargets(to, chromaticScaleFrom(aroundOctave, next, LYDIAN_STEPS)) : ringMove.to);
    return aroundOctave[next];
  }

  /**
   * With an anchor: turn the circle to put the next chromatic note at the
   * top, at the base tone. The diatonic scale's first note moves on by one
   * too, so the scale stays about where it was on the page while the circle
   * turns under it.
   */
  function shiftAnchor(direction: Direction) {
    const diatonic = diatonicStep(direction);

    setAnchorIndex(wrap(anchorIndex + direction));
    setStartIndex(diatonic.start);
    setDiatonicPlace(diatonic.place);
    turnTo(turn.to + direction * gapTo(anchorIndex, direction), diatonic.rings);
  }

  /** With an anchor: move the diatonic scale's first note round the circle, which stays still. */
  function shiftDiatonic(direction: Direction) {
    const diatonic = diatonicStep(direction);

    setStartIndex(diatonic.start);
    setDiatonicPlace(diatonic.place);
    turnTo(turn.to, diatonic.rings);
  }

  return {
    startIndex,
    anchorIndex,
    rotation,
    diatonicScale,
    ringPlaces,
    noteAt,
    aboveTop,
    shiftStart,
    shiftAnchor,
    shiftDiatonic,
  };
}
