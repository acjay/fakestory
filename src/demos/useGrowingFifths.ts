/**
 * Notes added to the octave circle a fifth at a time, each sliding clockwise
 * from the one before, with an arc behind it counting up to +702¢, then
 * sounding as it lands. Shared by the demos that grow a scale in steps.
 *
 * `notes` are every note the demo will show, in the order the fifths add
 * them; `count` of them are on the circle. `grow` adds notes, one after
 * another; `show` puts a number of them there at once.
 */

import { useState } from 'react';

import { ratioToCents } from '../music/pitch';
import { PERFECT_FIFTH } from '../music/pitchClasses';
import { prefersReducedMotion } from '../motion';
import { useSlide } from './useSlide';
import { useTimers } from './useTimers';
import type { CircleNote } from './views/OctaveCircle';

/** A perfect fifth, about 702 cents: how far each new note slides. */
export const FIFTH_CENTS = ratioToCents(PERFECT_FIFTH);

export function useGrowingFifths({
  notes,
  startCount,
  slideMs,
  onLand,
}: {
  notes: CircleNote[];
  startCount: number;
  slideMs: number;

  /** Called for the last note already there as the first slides (from the click, so browsers allow sound), then for each note as it lands. */
  onLand: (note: CircleNote) => void;
}) {
  // How many notes are on the circle, and while they're being added, which
  // addition it is (restarting the slide) and whether it's still going.
  const [count, setCount] = useState(startCount);
  const [growth, setGrowth] = useState(0);
  const [isGrowing, setIsGrowing] = useState(false);
  const [ms, setMs] = useState(slideMs);
  const progress = useSlide(growth, growth > 0, ms);
  const landings = useTimers();

  /** Put this many notes on the circle at once, stopping any being added. */
  function show(next: number) {
    landings.clear();
    setIsGrowing(false);
    setCount(next);
  }

  /**
   * Add notes, one after another, from `from` on the circle to `to`, each
   * taking `duration` (default `slideMs`) to slide; at once, for reduced motion.
   */
  function grow(from: number, to: number, duration = slideMs) {
    if (prefersReducedMotion() || to <= from) {
      show(to);
      return;
    }

    landings.clear();
    setMs(duration);
    setCount(from + 1);
    setGrowth((additions) => additions + 1);
    setIsGrowing(true);
    onLand(notes[from - 1]);

    for (let added = from + 1; added <= to; added++) {
      landings.at((added - from) * duration, () => {
        onLand(notes[added - 1]);
        if (added < to) {
          setCount(added + 1);
          setGrowth((additions) => additions + 1);
        } else {
          setIsGrowing(false);
        }
      });
    }
  }

  // The newest note, sliding a fifth clockwise from the one before.
  const newest = isGrowing ? notes[count - 1] : null;
  const previous = newest ? notes[count - 2] : null;
  const sliding = newest !== null && progress < 1;
  const slidCents = previous ? previous.cents + FIFTH_CENTS * progress : 0;

  return {
    count,

    /** The notes on the circle now, the newest wherever it has slid to. */
    shown: notes.slice(0, count).map((note) => (sliding && note === newest ? { ...note, cents: slidCents } : note)),

    /** How many have landed: all but a note still sliding. */
    landed: sliding ? count - 1 : count,

    movingId: sliding ? (newest?.id ?? null) : null,

    /** The arc from the note before to the newest, for OctaveCircle's `move`, while notes are being added. */
    move:
      previous && newest
        ? { from: previous.cents, to: slidCents, label: `+${Math.round(FIFTH_CENTS * progress)}¢` }
        : null,

    grow,
    show,
  };
}
