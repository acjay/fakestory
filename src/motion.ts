/**
 * What the site's animations share: whether the reader would rather do
 * without motion, and how a move eases in and out.
 */

/** Whether the reader would rather do without motion (never, where there's no window, e.g. prerendering). */
export function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** Slow at both ends, like something set moving and coming to rest: from 0 to 1, as `t` goes from 0 to 1. */
export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}
