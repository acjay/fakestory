/**
 * A number that eases toward its target whenever the target changes, for
 * animating a drawing: over `ms`, from wherever it is (even partway through
 * the last change), then `onArrive`. At once, without motion, for readers
 * who'd rather not have it. It starts at its first target, without easing.
 */

import { useEffect, useRef, useState } from 'react';

export function useEased(target: number, ms: number, onArrive?: () => void): number {
  const [value, setValue] = useState(target);
  const current = useRef(target);

  // The latest callback, without restarting the easing when only it changes.
  const latestOnArrive = useRef(onArrive);
  latestOnArrive.current = onArrive;

  useEffect(() => {
    const from = current.current;
    if (from === target) {
      return;
    }

    const show = (next: number) => {
      current.current = next;
      setValue(next);
    };

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(target);
      latestOnArrive.current?.();
      return;
    }

    let frame = requestAnimationFrame(function tick(startedAt) {
      const step = (now: number) => {
        const t = Math.min(1, (now - startedAt) / ms);
        show(from + (target - from) * easeInOut(t));
        if (t < 1) {
          frame = requestAnimationFrame(step);
        } else {
          latestOnArrive.current?.();
        }
      };
      step(startedAt);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);

  return value;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}
