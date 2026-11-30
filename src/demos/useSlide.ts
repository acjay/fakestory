/**
 * Progress of a slide animation, from 0 to 1, restarting whenever `key`
 * changes while `animate` is true. Otherwise (and on the server, and for
 * readers who prefer reduced motion) it's 1: things are simply in place.
 */

import { useEffect, useState } from 'react';

export function useSlide(key: unknown, animate: boolean, duration: number): number {
  // The progress, and the key it belongs to.
  const [slide, setSlide] = useState({ key, progress: 1 });

  useEffect(() => {
    if (!animate || prefersReducedMotion()) {
      setSlide({ key, progress: 1 });
      return;
    }

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setSlide({ key, progress: easeInOut(t) });
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // Restart only for a new key; `animate` and `duration` are read when it changes.
  }, [key]);

  // A new key shows the slide's start straight away, on the very render that
  // brings it, rather than its end for a frame until the animation begins.
  if (slide.key !== key) {
    return animate && !prefersReducedMotion() ? 0 : 1;
  }
  return slide.progress;
}

function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** Slow at both ends, like something set moving and coming to rest. */
function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}
