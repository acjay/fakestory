/**
 * The landing page's splash (see splash.ts): behind the title, from edge to
 * edge of the window, faded so the title reads over it. Only decoration.
 *
 * It drifts very slowly, the notes traveling along the strand: redrawn a few
 * times a second, which is plenty at that pace, and only while it's in view.
 * Still, as first drawn, for readers who'd rather not have motion.
 *
 * Readers can keep it on behind the other pages, too (SiteBackground).
 */

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';

import { useBackground } from './background';
import { SPLASH_HEIGHT, SPLASH_WIDTH, splashPieces } from './splash';
import { prefersReducedMotion } from './motion';

/** How often it's redrawn while drifting. */
const FRAMES_PER_SECOND = 20;

/** The splash behind the other pages, fixed in the window, unless the reader has turned it off (see background.ts). */
export function SiteBackground() {
  const isOn = useBackground();
  // Its notes smaller than on the opening page, so they're specks behind the text rather than
  // blots, and drifting at half the pace, so it draws the eye less while reading.
  return isOn ? <Splash className="is-site-background" noteScale={2 / 3} pace={0.5} /> : null;
}

/** `noteScale` sizes the notes, and `pace` sets how fast it drifts, against the opening page's. */
export function Splash({
  className,
  noteScale = 1,
  pace = 1,
}: {
  className?: string;
  noteScale?: number;
  pace?: number;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const seconds = useDrift(ref, pace);
  const pieces = useMemo(() => splashPieces(seconds), [seconds]);

  return (
    <svg
      ref={ref}
      className={className ? `splash ${className}` : 'splash'}
      viewBox={`0 0 ${SPLASH_WIDTH} ${SPLASH_HEIGHT}`}
      // Filling the window's width, and cropped at the sides when it's narrow.
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {pieces.map((piece, i) =>
        piece.kind === 'strand' ? (
          <line
            key={i}
            className="splash-strand"
            x1={piece.from.x.toFixed(1)}
            y1={piece.from.y.toFixed(1)}
            x2={piece.to.x.toFixed(1)}
            y2={piece.to.y.toFixed(1)}
            strokeWidth={piece.width.toFixed(2)}
          />
        ) : (
          <circle
            key={`note-${piece.id}`}
            className="splash-note"
            cx={piece.at.x.toFixed(1)}
            cy={piece.at.y.toFixed(1)}
            r={(piece.radius * noteScale).toFixed(1)}
            fill={piece.color}
            strokeWidth={((piece.radius * noteScale) / 6).toFixed(1)}
          />
        ),
      )}
    </svg>
  );
}

/**
 * How many seconds the splash has drifted: counting up while it's on screen
 * (and the page is showing), at `pace` times the clock's, held while it
 * isn't, and 0 throughout for readers who prefer less motion.
 */
function useDrift(ref: RefObject<SVGSVGElement | null>, pace: number): number {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element || prefersReducedMotion()) {
      return;
    }

    let isVisible = true;
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
    });
    observer.observe(element);

    // Time spent in view, frame to frame: a frame after a pause (or a hidden tab) adds nothing.
    let drifted = 0;
    let lastFrame: number | null = null;
    let lastDrawn = 0;
    let frame = requestAnimationFrame(function tick(now) {
      if (isVisible && lastFrame !== null) {
        drifted += (Math.min(now - lastFrame, 100) / 1000) * pace;
      }
      lastFrame = now;

      if (now - lastDrawn >= 1000 / FRAMES_PER_SECOND) {
        lastDrawn = now;
        setSeconds(drifted);
      }
      frame = requestAnimationFrame(tick);
    });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [ref, pace]);

  return seconds;
}
