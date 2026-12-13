/**
 * How the interval moves round the octave circle when the notes change.
 *
 * The interval is a stretch of the circle from the bottom note to the top
 * one, in chromatic steps: `low` and `high` count steps from α (F) in order
 * of pitch, and run past 12 when the interval wraps past the top of the
 * circle. `reach` is how far the diatonic bracket reaches past the top note,
 * as a share of its usual overhang: 1 normally, −1 when it's folded back to
 * a single tick just before the bottom note.
 *
 * - **One note moves one letter** (and the interval changes by a step, not
 *   wrapping round to the far side): the end that moved eases to its new
 *   note, the hops at that end growing or shrinking, so neighbouring
 *   intervals can be compared.
 * - **Anything else** (a jump, both notes at once, a swap): a reset. The
 *   bracket folds back to a tick before the bottom note, the tick slides to
 *   the new bottom note, then sweeps round to the new top one while the
 *   chromatic hops count their way there.
 *
 * Without motion, for readers who'd rather not have it, it's at its place at
 * once.
 */

import { useEffect, useRef, useState } from 'react';

import { easeInOut, prefersReducedMotion } from '../../motion';

export type SpanPlace = { low: number; high: number; reach: number };

/** A stretch of the move: where to go, how long to take, and how to pace it. */
type Leg = { to: SpanPlace; ms: number; ease: (t: number) => number };

/** The interval's ends, from one step to the next. */
const ADJACENT_MS = 260;
/** A reset: the bracket folding back to a tick, the tick sliding to the new bottom note, the sweep up. */
const FOLD_MS = 200;
const SLIDE_MS = 240;
const SWEEP_MS_PER_STEP = 70;
const SWEEP_MIN_MS = 200;

const linear = (t: number) => t;

/** `value`, moved by whole octaves (12 steps) to be as near `near` as it can. */
const nearest = (value: number, near: number) => value + 12 * Math.round((near - value) / 12);

/**
 * The legs from one place to the next. `moved` says whether only one note changed, by one letter;
 * the move is adjacent if, on top of that, the end that moved goes at most a whole step.
 */
export function legsBetween(from: SpanPlace, to: { low: number; steps: number }, moved: boolean): Leg[] {
  const low = nearest(to.low, from.low);
  const target = { low, high: low + to.steps, reach: 1 };

  const isAdjacent =
    moved && from.reach === 1 && Math.abs(target.low - from.low) <= 2 && Math.abs(target.high - from.high) <= 2;
  if (isAdjacent) {
    return [{ to: target, ms: ADJACENT_MS, ease: easeInOut }];
  }

  return [
    { to: { low: from.low, high: from.low, reach: -1 }, ms: FOLD_MS, ease: easeInOut },
    { to: { low, high: low, reach: -1 }, ms: SLIDE_MS, ease: easeInOut },
    { to: target, ms: Math.max(SWEEP_MIN_MS, to.steps * SWEEP_MS_PER_STEP), ease: linear },
  ];
}

const between = (a: SpanPlace, b: SpanPlace, t: number): SpanPlace => ({
  low: a.low + (b.low - a.low) * t,
  high: a.high + (b.high - a.high) * t,
  reach: a.reach + (b.reach - a.reach) * t,
});

/**
 * The interval's place as drawn, moving to `low` (the bottom note, in steps from α) and `steps`
 * (how many chromatic steps up the top note is) whenever they change. `isOneStep` says whether
 * the change from the last pair of notes was one note moving one letter.
 */
export function useSpanMotion(low: number, steps: number, isOneStep: boolean): SpanPlace {
  const [place, setPlace] = useState<SpanPlace>({ low, high: low + steps, reach: 1 });
  const current = useRef(place);

  // Only the latest flag matters, and it shouldn't restart the move on its own.
  const latestIsOneStep = useRef(isOneStep);
  latestIsOneStep.current = isOneStep;

  useEffect(() => {
    const from = current.current;
    const legs = legsBetween(from, { low, steps }, latestIsOneStep.current);
    const end = legs.at(-1)!.to;
    if (end.low === from.low && end.high === from.high && end.reach === from.reach) {
      return;
    }

    const show = (next: SpanPlace) => {
      current.current = next;
      setPlace(next);
    };

    if (prefersReducedMotion()) {
      show(end);
      return;
    }

    // Each leg starts where the last one ended; the first, from wherever the interval is now.
    let leg = 0;
    let legFrom = from;
    let legStart: number | undefined;
    let frame = requestAnimationFrame(function step(now) {
      legStart ??= now;
      const { to, ms, ease } = legs[leg];
      const t = Math.min(1, (now - legStart) / ms);
      show(between(legFrom, to, ease(t)));
      if (t === 1) {
        if (leg === legs.length - 1) {
          return;
        }
        leg += 1;
        legFrom = to;
        legStart = now;
      }
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [low, steps]);

  return place;
}
